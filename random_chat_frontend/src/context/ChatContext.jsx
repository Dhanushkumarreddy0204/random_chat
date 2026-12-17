import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocketStatus } from './hooks';

import { ChatContext } from './hooks';
const initial = { status: 'IDLE', messages: [], participants: [], count: 0 };
const unavailable = { success: false, message: 'Connection interrupted. Try again.' };

export function ChatProvider({ children }) {
    const { socket, connected, connectionError } = useSocketStatus();
    const navigate = useNavigate();
    const router = useRef(navigate);
    const [chat, setChat] = useState(initial);
    const [ready, setReady] = useState(false);
    const [busy, setBusy] = useState(false);
    const eventCode = useRef('');
    const actionPending = useRef(false);
    useEffect(() => { router.current = navigate; }, [navigate]);
    const request = useCallback(async (event, data) => {
        if (!socket?.connected) return unavailable;
        try {
            return await socket.timeout(8000).emitWithAck(event, data);
        } catch {
            return unavailable;
        }
    }, [socket]);

    useEffect(() => {
        if (!socket) return;
        let mounted = true;
        const receiveMatch = payload => {
            if (!mounted) return;
            setChat({ ...initial, ...payload, status: 'CHATTING' });
            router.current(`/chat/${payload.roomId}`, { replace: true });
        };
        const sync = async () => {
            setReady(false);
            const payload = await request('request_sync');
            if (!mounted || !socket.connected) return;
            if (payload.state === 'MATCHED') receiveMatch(payload);
            if (payload.state === 'QUEUED') {
                setChat({ ...initial, ...payload, status: 'WAITING' });
                router.current('/waiting-room', { replace: true });
            }
            if (payload.state === 'IDLE') {
                setChat(current => {
                    if (current.status === 'WAITING') return { ...current, status: 'TIMEOUT' };
                    if (current.status === 'CHATTING') return { ...current, status: 'ENDED' };
                    return current;
                });
            }
            setReady(payload.success);
        };
        const receive = message => setChat(current => current.roomId === message.roomId &&
            !current.messages.some(item => item.id === message.id)
            ? { ...current, messages: [...current.messages, message] } : current);
        const updateCount = ({ type, count }) => setChat(current => current.type === type ? { ...current, count } : current);
        const timeout = () => setChat(current => current.status === 'WAITING' ? { ...current, status: 'TIMEOUT' } : current);
        const left = ({ roomId, username }) => setChat(current => current.roomId === roomId
            ? { ...current, status: 'ENDED', endedBy: username } : current);
        const offline = () => setReady(false);

        socket.on('connect', sync);
        socket.on('disconnect', offline);
        socket.on('match_found', receiveMatch);
        socket.on('receive-message', receive);
        socket.on('user_joined_queue', updateCount);
        socket.on('match_timeout', timeout);
        socket.on('user_left', left);
        if (socket.connected) sync();
        return () => {
            mounted = false;
            socket.off('connect', sync);
            socket.off('disconnect', offline);
            socket.off('match_found', receiveMatch);
            socket.off('receive-message', receive);
            socket.off('user_joined_queue', updateCount);
            socket.off('match_timeout', timeout);
            socket.off('user_left', left);
        };
    }, [socket, request]);

    async function act(event, data, onSuccess) {
        if (actionPending.current) return { success: false, message: 'Please wait for the current action.' };
        actionPending.current = true;
        setBusy(true);
        try {
            const result = await request(event, data);
            if (result.success) onSuccess?.(result);
            return result;
        } finally {
            actionPending.current = false;
            setBusy(false);
        }
    }

    function showQueue(payload) {
        setChat({ ...initial, type: payload.type, event: payload.event, startedAt: payload.startedAt, status: 'WAITING', count: 1 });
        navigate('/waiting-room', { replace: true });
    }

    const joinQueue = (type, code = '') => act('join_queue', { type, code }, payload => {
        eventCode.current = code;
        showQueue(payload);
    });
    const retryQueue = () => chat.event && !eventCode.current
        ? Promise.resolve({ success: false, message: 'Return to the lobby and enter the event code again.' })
        : joinQueue(chat.type, eventCode.current);
    const leaveQueue = async () => {
        if (!connected || chat.status === 'TIMEOUT') {
            setChat(initial);
            navigate('/dashboard', { replace: true });
            return { success: true };
        }
        return act('leave_queue', undefined, () => {
            setChat(initial);
            navigate('/dashboard', { replace: true });
        });
    };

    const finish = save => act(save ? 'save_chat' : 'discard_chat', { roomId: chat.roomId }, () => {
        setChat(initial);
        navigate(save ? '/saved-chats' : '/dashboard', { replace: true });
    });

    return (
        <ChatContext.Provider value={{
            chat, busy, ready: Boolean(socket && ready && connected), connected, connectionError, joinQueue, leaveQueue, retryQueue,
            sendMessage: (message, clientId) => request('send_message', { roomId: chat.roomId, message, clientId }),
            skipChat: () => act('skip_chat', { roomId: chat.roomId }, () => {
                setChat(initial);
                navigate('/dashboard', { replace: true });
            }),
            reportUser: (target, reason) => act('report_user', { roomId: chat.roomId, target, reason }),
            blockUser: target => act('block_user', { roomId: chat.roomId, target }),
            finish
        }}>
            {children}
        </ChatContext.Provider>
    );
}
