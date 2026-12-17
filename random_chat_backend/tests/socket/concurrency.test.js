const jwt = require('jsonwebtoken');
const TestClient = require('./TestClient');
const User = require('../../src/models/User');
const Chat = require('../../src/models/Chat');
const server = require('../../src/server');

test('20 simultaneous clients exchange messages in 10 isolated rooms', async () => {
    await new Promise(resolve => server.listen(0, resolve));
    const clients = Array.from({ length: 20 }, () => new TestClient(server.address().port));
    try {
        const accounts = await User.insertMany(clients.map((_, index) => ({
            username: 'guest' + index,
            email: 'guest' + index + '@example.com',
            passwordHash: 'unused-test-account'
        })));
        await Promise.all(clients.map((client, index) => client.connect(jwt.sign({
            userId: accounts[index].id, username: accounts[index].username
        }, process.env.JWT_SECRET, { expiresIn: '1m' }))));
        await Promise.all(clients.map(client => client.socket.emitWithAck('join_queue', { type: 'DUO' })));
        const matches = await Promise.all(clients.map(client => client.waitFor('match_found', 8000)));
        expect(new Set(matches.map(match => match.roomId)).size).toBe(10);
        const replies = await Promise.all(clients.map((client, index) =>
            client.socket.emitWithAck('send_message', { roomId: matches[index].roomId, message: accounts[index].username })
        ));
        expect(replies.every(reply => reply.success)).toBe(true);
        await Promise.all(clients.map(async (client, index) => {
            const first = await client.waitFor('receive-message');
            const second = await client.waitFor('receive-message');
            const { roomId, participants } = matches[index];
            expect([first.roomId, second.roomId]).toEqual([roomId, roomId]);
            expect([first.text, second.text].sort()).toEqual(participants.map(p => p.username).sort());
        }));
        expect(await Chat.countDocuments({ messages: { $size: 2 } })).toBe(10);
    } finally {
        clients.forEach(client => client.disconnect());
        await new Promise(resolve => server.close(resolve));
    }
}, 30000);
