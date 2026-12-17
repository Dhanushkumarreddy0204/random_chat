const { Mutex } = require('async-mutex');
const { isValidObjectId } = require('mongoose');
const Chat = require('../models/Chat');
const { Block, Report } = require('../models/Safety');
const { manager: users, UserState } = require('./UserStateManager');
const queue = require('./SafetyQueue');
const rooms = require('./RoomRegistry');
const metrics = require('./MetricsService');
const logger = require('../utils/logger');
const { getEvent } = require('../config/event');

const ROOM_LIMITS = { DUO: 2, TRIO: 3, GROUP: 4 };
const QUEUE_TIMEOUT = 60_000;
const RECONNECT_GRACE = 15_000;
const CHAT_RETENTION = 24 * 60 * 60 * 1000;
const reportReasons = ['Harassment', 'Spam', 'Other'];
const fail = (message) => ({ success: false, message });
const ok = (data) => ({ success: true, ...data });
const expiry = () => new Date(Date.now() + CHAT_RETENTION);
const getRoomId = (data) => typeof data === 'string' ? data : data?.roomId;
const channel = (type, event) => `queue:${type}:${event?.id || ''}`;

class SocketManager {
    constructor(io) {
        this.io = io;
        this.mutex = new Mutex();
        this.waiting = new Map();
        this.grace = new Map();
        this.skipped = new Map();
        io.on('connection', socket => this.connect(socket));
    }

    async shutdown() {
        this.stopping = true;
        this.io.disconnectSockets(true);
        await this.mutex.runExclusive(async () => {
            for (const timer of this.grace.values()) clearTimeout(timer);
            this.grace.clear();
            for (const id of this.waiting.keys()) await this.removeWaiting(id);
            for (const [roomId, room] of Object.entries(rooms.rooms)) {
                await this.close(roomId, { userId: room.users[0] }, 'ABANDONED');
            }
            this.skipped.clear();
        });
    }

    connect(socket) {
        const { userId } = socket.user;
        const previous = users.getUser(userId);
        clearTimeout(this.grace.get(userId));
        this.grace.delete(userId);
        users.setUser(userId, { socketId: socket.id, state: previous?.state || UserState.IDLE });
        this.io.sockets.sockets.get(previous?.socketId)?.disconnect(true);
        metrics.updateActiveUsers(this.io.engine.clientsCount);

        const handle = (event, action, responseEvent) => {
            socket.on(event, (data, ack) => {
                if (typeof data === 'function') {
                    ack = data;
                    data = undefined;
                }
                const reply = result => {
                    if (typeof ack === 'function') ack(result);
                    if (responseEvent) socket.emit(responseEvent, result);
                };
                const now = Date.now();
                if (!socket.actionWindow || now - socket.actionWindow.start >= 1000) {
                    socket.actionWindow = { start: now, count: 0 };
                }
                if (++socket.actionWindow.count > 15) return reply(fail('Too many requests. Try again in a moment.'));
                this.run(async () => {
                    if (!socket.connected || users.getUser(userId)?.socketId !== socket.id || Date.now() >= socket.user.expiresAt) {
                        reply(fail('Reconnect or sign in again.'));
                        return;
                    }
                    const result = await action(data, reply);
                    if (result) reply(result);
                }, reply);
            });
        };

        handle('request_sync', async () => this.sync(socket), 'sync_state_response');
        handle('join_queue', (data, reply) => this.enqueue(socket, data?.type, data?.code, reply), 'waiting_status');
        handle('leave_queue', async () => {
            await this.removeWaiting(userId);
            const roomId = users.getUser(userId)?.roomId;
            if (roomId) await this.close(roomId, socket.user, 'ABANDONED');
            return ok();
        });
        handle('join-room', async data => {
            const roomId = getRoomId(data);
            const room = this.activeRoom(socket, roomId);
            if (!room) return fail('This room is unavailable.');
            await socket.join(roomId);
            return ok({ roomId });
        }, 'room_joined');
        handle('send_message', data => this.send(socket, data));
        handle('save_chat', data => this.finish(socket, getRoomId(data), true), 'chat_saved');
        handle('discard_chat', data => this.finish(socket, getRoomId(data), false), 'chat_discarded');
        handle('end-chat', data => this.exit(socket, getRoomId(data)));
        handle('leave-room', data => this.exit(socket, getRoomId(data)));
        handle('skip_chat', async (data) => {
            const roomId = getRoomId(data);
            const room = this.activeRoom(socket, roomId);
            if (!room) return fail('This room has ended.');
            await this.close(roomId, socket.user, 'SKIPPED');
            // Require a new join and exclude the previous partners for five minutes.
            for (const id of room.users) {
                if (id !== userId) this.skipped.set([userId, id].sort().join(':'), Date.now() + 300_000);
            }
            return ok({ roomId, state: UserState.IDLE });
        }, 'chat_skipped');
        handle('report_user', data => this.safety(socket, data, false));
        handle('block_user', data => this.safety(socket, data, true));

        socket.on('disconnect', () => {
            metrics.updateActiveUsers(this.io.engine.clientsCount);
            this.run(async () => {
                if (users.getUser(userId)?.socketId !== socket.id) return;
                if (!users.getUser(userId)?.roomId) {
                    await this.removeWaiting(userId);
                    users.reset(userId);
                    return;
                }
                this.grace.set(userId, setTimeout(() => {
                    this.run(async () => {
                        this.grace.delete(userId);
                        const session = users.getUser(userId);
                        if (session?.socketId !== socket.id) return;
                        try {
                            if (session.roomId) await this.close(session.roomId, socket.user, 'ABANDONED');
                        } finally {
                            if (users.getUser(userId)?.socketId === socket.id) users.reset(userId);
                        }
                    });
                }, RECONNECT_GRACE).unref());
            });
        });
    }

    run(task, reply) {
        this.mutex.runExclusive(() => this.stopping ? undefined : task()).catch(error => {
            logger.error({ msg: 'Chat operation failed', error: error.message });
            reply?.(fail('Could not complete that request. Try again.'));
        });
    }

    activeRoom(socket, roomId) {
        if (!isValidObjectId(roomId)) return null;
        const { userId } = socket.user;
        const room = rooms.getRoom(roomId);
        return room?.users.includes(userId) && users.getUser(userId)?.roomId === roomId ? room : null;
    }

    async sync(socket) {
        const { userId } = socket.user;
        const session = users.getUser(userId);
        const room = this.activeRoom(socket, session?.roomId);
        if (room) {
            const chat = await Chat.findOne({ _id: session.roomId, status: 'ACTIVE' }).select('messages').lean();
            if (!chat) return ok({ state: UserState.IDLE });
            await socket.join(session.roomId);
            return ok({
                state: UserState.MATCHED,
                ...this.roomPayload(session.roomId, room),
                restored: true,
                messages: chat.messages.map(message => this.formatMessage(message, session.roomId))
            });
        }
        const entry = this.waiting.get(userId);
        if (entry) {
            const count = await queue.getQueueLength(entry.type, candidate => candidate.event?.id === entry.event?.id);
            await socket.join(channel(entry.type, entry.event));
            return ok({ state: UserState.QUEUED, type: entry.type, event: entry.event, startedAt: entry.timestamp, count });
        }
        return ok({ state: UserState.IDLE });
    }

    async enqueue(socket, type, code, reply) {
        const { userId, username } = socket.user;
        if (!Object.hasOwn(ROOM_LIMITS, type) || !users.canJoinQueue(userId)) {
            return fail('You cannot join that queue right now.');
        }
        const event = code ? getEvent(code) : undefined;
        if (code && (socket.lastInviteAttempt || 0) + 1500 > Date.now()) return fail('Wait a moment and try again.');
        if (code) socket.lastInviteAttempt = Date.now();
        if ((code && !event) || (event && type !== 'DUO')) return fail('That event code is invalid.');

        const entry = { userId, username, type, event, timestamp: Date.now() };
        await queue.enqueue(type, entry);
        users.setUser(userId, { state: UserState.QUEUED });
        entry.timer = setTimeout(() => {
            this.run(async () => {
                if (this.waiting.get(userId) !== entry) return;
                await this.removeWaiting(userId, 'timeout');
                this.io.sockets.sockets.get(users.getUser(userId)?.socketId)?.emit('match_timeout', {
                    message: 'No match was available this time.'
                });
            });
        }, QUEUE_TIMEOUT).unref();
        this.waiting.set(userId, entry);
        await socket.join(channel(type, event));
        reply(ok({ type, event, startedAt: entry.timestamp }));
        try {
            await this.publishQueue(type, event);
            await this.match(type, event);
        } catch (error) {
            logger.error({ msg: 'Matchmaking failed', error: error.message });
        }
    }

    async publishQueue(type, event) {
        const count = await queue.getQueueLength(type, candidate => candidate.event?.id === event?.id);
        const total = event ? await queue.getQueueLength(type) : count;
        this.io.to(channel(type, event)).emit('user_joined_queue', { type, count });
        metrics.updateQueueLength(type, total);
    }

    async removeWaiting(userId, outcome = 'canceled') {
        const entry = this.waiting.get(userId);
        if (!entry) return;
        clearTimeout(entry.timer);
        this.waiting.delete(userId);
        const socket = this.io.sockets.sockets.get(users.getUser(userId)?.socketId);
        await socket?.leave(channel(entry.type, entry.event));
        await queue.remove(userId);
        users.setToIdle(userId);
        metrics.recordQueueOutcome(entry, outcome);
        await this.publishQueue(entry.type, entry.event);
    }

    async select(candidates, type, event) {
        const eligible = candidates.filter(candidate => candidate.event?.id === event?.id &&
            this.io.sockets.sockets.has(users.getUser(candidate.userId)?.socketId));
        if (eligible.length < ROOM_LIMITS[type]) return [];

        const ids = eligible.map(candidate => candidate.userId);
        const blocks = await Block.find({ owner: { $in: ids }, target: { $in: ids } }).select('owner target').lean();
        const excluded = new Set(blocks.flatMap(({ owner, target }) => [`${owner}:${target}`, `${target}:${owner}`]));
        for (const [pair, until] of this.skipped) {
            if (until <= Date.now()) this.skipped.delete(pair);
            else {
                excluded.add(pair);
                excluded.add(pair.split(':').reverse().join(':'));
            }
        }
        for (let start = 0; start <= eligible.length - ROOM_LIMITS[type]; start += 1) {
            const group = [eligible[start]];
            for (const candidate of eligible.slice(start + 1)) {
                if (!group.every(member => !excluded.has(`${candidate.userId}:${member.userId}`))) continue;
                group.push(candidate);
                if (group.length === ROOM_LIMITS[type]) return group;
            }
        }
        return [];
    }

    async match(type, event) {
        const participants = await queue.tryExtractMatch(type, ROOM_LIMITS[type], entries => this.select(entries, type, event));
        if (!participants) return;

        let chat;
        try {
            chat = await Chat.create({
                type,
                event: event?.id,
                participants: participants.map(entry => entry.userId),
                status: 'ACTIVE',
                expiresAt: expiry()
            });
        } catch (error) {
            metrics.incrementFailedMatch();
            await queue.returnToFront(type, participants);
            throw error;
        }

        const roomId = String(chat._id);
        const connections = participants.map(entry => ({ ...entry, socketId: users.getUser(entry.userId).socketId }));
        rooms.createRoom(roomId, connections, type);
        const room = rooms.getRoom(roomId);
        room.participants = participants.map(({ userId, username }) => ({ userId, username }));
        room.senders = new Set();
        room.event = event;
        metrics.incrementMatch();

        for (const entry of connections) {
            clearTimeout(entry.timer);
            this.waiting.delete(entry.userId);
            metrics.recordQueueOutcome(entry, 'matched');
            users.setUser(entry.userId, { state: UserState.MATCHED, roomId });
            const socket = this.io.sockets.sockets.get(entry.socketId);
            await socket?.leave(channel(type, event));
            await socket?.join(roomId);
        }
        this.io.to(roomId).emit('match_found', this.roomPayload(roomId, room));
        await this.publishQueue(type, event);
    }

    roomPayload(roomId, room) {
        return { roomId, type: room.mode, participants: room.participants, event: room.event };
    }

    formatMessage(message, roomId) {
        return {
            id: String(message._id),
            roomId,
            senderId: String(message.sender),
            senderName: message.senderName,
            text: message.text,
            timestamp: message.timestamp
        };
    }

    async send(socket, data) {
        const { userId, username } = socket.user;
        const roomId = getRoomId(data);
        const text = typeof data?.message === 'string' ? data.message.trim() : '';
        const clientId = typeof data?.clientId === 'string' && /^[a-zA-Z0-9-]{1,64}$/.test(data.clientId) ? data.clientId : undefined;
        const room = this.activeRoom(socket, roomId);
        if (!room) return fail('This room is unavailable.');
        if (!text || text.length > 500) return fail('Enter a message of up to 500 characters.');
        const now = Date.now();
        if (!socket.messageWindow || now - socket.messageWindow.start >= 1000) {
            socket.messageWindow = { start: now, count: 0 };
        }
        if (++socket.messageWindow.count > 5) return fail('You’re sending messages too quickly.');
        if (clientId) {
            const previous = await Chat.findOne({ _id: roomId, status: 'ACTIVE', participants: userId }, {
                messages: { $elemMatch: { sender: userId, clientId } }
            });
            if (previous?.messages.length) return ok({ message: this.formatMessage(previous.messages[0], roomId) });
        }
        const chat = await Chat.findOneAndUpdate(
            { _id: roomId, status: 'ACTIVE', participants: userId },
            {
                $push: { messages: { sender: userId, senderName: username, text, clientId, timestamp: new Date() } },
                $set: { expiresAt: expiry() }
            },
            { new: true, projection: { messages: { $slice: -1 } } }
        );
        if (!chat?.messages.length) return fail('This chat has ended.');
        const message = this.formatMessage(chat.messages[0], roomId);
        const previousSenders = room.senders.size;
        room.senders.add(userId);
        if (previousSenders === 1 && room.senders.size === 2) metrics.recordTwoWayRoom(room);
        this.io.to(roomId).emit('receive-message', message);
        metrics.incrementMessages();
        return ok({ message });
    }

    async exit(socket, roomId) {
        if (!this.activeRoom(socket, roomId)) return fail('This chat has ended.');
        await this.close(roomId, socket.user, 'ABANDONED');
        return ok();
    }

    async close(roomId, actor, status) {
        const room = rooms.getRoom(roomId);
        if (!room) return;
        await Chat.updateOne(
            { _id: roomId, status: 'ACTIVE', participants: actor.userId },
            { $set: { status, endedAt: new Date(), expiresAt: expiry() } }
        );
        metrics.decrementActiveChat();
        for (const userId of room.users) users.setToIdle(userId);
        this.io.to(roomId).emit('user_left', { roomId, userId: actor.userId, username: actor.username });
        this.io.in(roomId).socketsLeave(roomId);
        rooms.deleteRoom(roomId);
    }

    async finish(socket, roomId, save) {
        const { userId } = socket.user;
        if (!isValidObjectId(roomId)) return fail('This conversation is unavailable.');
        if (this.activeRoom(socket, roomId)) await this.close(roomId, socket.user, 'ABANDONED');
        const filter = { _id: roomId, participants: userId, status: { $ne: 'ACTIVE' } };
        const result = await Chat.updateOne(filter, Chat.savePreference(userId, save, expiry()));
        if (!result.matchedCount) return fail('This conversation is unavailable.');
        return ok({ roomId });
    }

    async safety(socket, data, block) {
        const { userId } = socket.user;
        const { roomId, target, reason } = data || {};
        if (!isValidObjectId(roomId) || !isValidObjectId(target) || userId === target) {
            return fail('Select someone from this conversation.');
        }
        const chat = await Chat.findOne({ _id: roomId, participants: { $all: [userId, target] } }).select('event').lean();
        if (!chat) return fail('That participant is unavailable.');
        if (block) {
            await Block.updateOne({ owner: userId, target }, { $setOnInsert: { owner: userId, target } }, { upsert: true });
            if (this.activeRoom(socket, roomId)) await this.close(roomId, socket.user, 'ABANDONED');
        } else {
            if (!reportReasons.includes(reason)) return fail('Choose a reason for the report.');
            await Report.updateOne(
                { reporter: userId, room: roomId, target },
                { $setOnInsert: { reporter: userId, room: roomId, target, reason, event: chat.event } },
                { upsert: true }
            );
        }
        return ok();
    }
}

module.exports = SocketManager;
