import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';

export default function ChatRoom() {
    const { user } = useAuth();
    const api = useChat();
    return <Conversation key={api.chat.roomId} api={api} userId={user.id || user._id} />;
}

function Conversation({ api, userId }) {
    const { chat, ready, busy, sendMessage, skipChat, finish, reportUser, blockUser } = api;
    const [draft, setDraft] = useState('');
    const [sending, setSending] = useState(false);
    const [panel, setPanel] = useState('');
    const [target, setTarget] = useState('');
    const [reason, setReason] = useState('Harassment');
    const [notice, setNotice] = useState('');
    const retry = useRef(null);
    const bottom = useRef(null);
    const ended = chat.status === 'ENDED';
    const partners = chat.participants.filter(person => person.userId !== userId);
    const title = partners.map(person => person.username).join(', ') || 'Conversation';

    useEffect(() => {
        bottom.current?.scrollIntoView({ block: 'nearest' });
    }, [chat.messages.length]);

    async function run(action, success) {
        setNotice('');
        const result = await action();
        if (result.success) success?.();
        else setNotice(result.message);
    }

    async function send(event) {
        event.preventDefault();
        const text = draft.trim();
        if (!text || sending || !ready || ended) return;
        const message = retry.current?.text === text ? retry.current : {
            text,
            id: Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')
        };
        retry.current = message;
        setSending(true);
        setNotice('');
        try {
            const result = await sendMessage(text, message.id);
            if (result.success) {
                retry.current = null;
                setDraft('');
            } else {
                setNotice(`Message unconfirmed. ${result.message}`);
            }
        } finally {
            setSending(false);
        }
    }

    function openSafety(action) {
        setTarget(partners[0]?.userId || '');
        setReason('Harassment');
        setNotice('');
        setPanel(action);
    }

    const safetyPanel = panel === 'report' || panel === 'block';
    const showFinish = panel === 'exit' || ended;

    return (
        <main className="rc-shell rc-chat-shell">
            <header className="rc-header rc-chat-header">
                <div><p className="rc-overline">{chat.event?.name || 'Random Chat'}</p><h1>{title}</h1></div>
                <span className="rc-status" role="status" data-online={ready && !ended}>{ended ? 'Ended' : ready ? 'Connected' : 'Reconnecting'}</span>
            </header>
            <div className="rc-chat-tools" aria-label="Conversation actions">
                <button className="rc-text" disabled={!ready || busy || !partners.length} onClick={() => openSafety('report')}>Report</button>
                <button className="rc-text" disabled={!ready || busy || !partners.length} onClick={() => openSafety('block')}>Block</button>
                <button className="rc-text" disabled={!ready || busy || ended} onClick={() => run(skipChat)}>Skip</button>
                <button className="rc-text" disabled={busy || ended} onClick={() => setPanel('exit')}>Exit</button>
            </div>
            <section className="rc-messages" aria-label="Messages" role="log">
                {chat.event?.prompt && <aside className="rc-chat-prompt"><strong>Conversation starter</strong><p>{chat.event.prompt}</p></aside>}
                {chat.messages.length === 0 && !ended && <p className="rc-messages-empty">Say hello to start the conversation.</p>}
                {chat.messages.map(message => {
                    const mine = message.senderId === userId;
                    return (
                        <div className="rc-message" data-mine={mine} key={message.id}>
                            {!mine && <strong>{message.senderName}</strong>}
                            <p>{message.text}</p>
                            <time dateTime={message.timestamp}>{new Date(message.timestamp).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time>
                        </div>
                    );
                })}
                <div ref={bottom} />
            </section>
            {notice && <p className="rc-notice rc-chat-notice" role="status">{notice}</p>}
            {safetyPanel ? (
                <form className="rc-chat-panel" onSubmit={event => {
                    event.preventDefault();
                    run(
                        () => panel === 'report' ? reportUser(target, reason) : blockUser(target),
                        () => {
                            setNotice(panel === 'report' ? 'Report submitted.' : 'Participant blocked from future matches.');
                            setPanel('');
                        }
                    );
                }}>
                    <h2>{panel === 'report' ? 'Report a participant' : 'Block a participant'}</h2>
                    <label>Participant
                        <select className="rc-input" value={target} onChange={e => setTarget(e.target.value)}>
                            {partners.map(person => <option key={person.userId} value={person.userId}>{person.username}</option>)}
                        </select>
                    </label>
                    {panel === 'report' ? (
                        <label>Reason
                            <select className="rc-input" value={reason} onChange={e => setReason(e.target.value)}>
                                <option>Harassment</option><option>Spam</option><option>Other</option>
                            </select>
                        </label>
                    ) : <p>Blocking ends this conversation and prevents future matches with this person.</p>}
                    <div className="rc-actions">
                        <button className="rc-button" disabled={busy || !ready || !target}>{panel === 'report' ? 'Submit report' : 'Block participant'}</button>
                        <button type="button" className="rc-button rc-secondary" disabled={busy} onClick={() => setPanel('')}>Cancel</button>
                    </div>
                </form>
            ) : showFinish ? (
                <section className="rc-chat-panel">
                    <h2>{ended ? 'Conversation ended' : 'Leave this conversation?'}</h2>
                    <p>Saving keeps a copy in your history. Unsaved transcripts are scheduled to expire after 24 hours. Other participants can keep their own saved copy.</p>
                    <div className="rc-actions">
                        <button className="rc-button" disabled={!ready || busy} onClick={() => run(() => finish(true))}>Save and leave</button>
                        <button className="rc-button rc-secondary" disabled={!ready || busy} onClick={() => run(() => finish(false))}>Leave without saving</button>
                        {!ended && <button className="rc-text" disabled={busy} onClick={() => setPanel('')}>Keep chatting</button>}
                    </div>
                </section>
            ) : (
                <form className="rc-compose" onSubmit={send}>
                    <input className="rc-input" aria-label="Message" placeholder={ready ? 'Write a message…' : 'Waiting for connection…'}
                        value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} disabled={sending} />
                    <button className="rc-button" disabled={!ready || sending || !draft.trim()}>{sending ? 'Sending…' : 'Send'}</button>
                </form>
            )}
        </main>
    );
}
