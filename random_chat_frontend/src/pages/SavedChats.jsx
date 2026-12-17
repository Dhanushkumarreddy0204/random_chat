import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { deleteChats } from '../api/chat';
import { useAuth } from '../context/AuthContext';

const date = value => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function SavedChats() {
    const { user } = useAuth();
    const userId = user.id || user._id;
    const [chats, setChats] = useState(null);
    const [open, setOpen] = useState(null);
    const [selected, setSelected] = useState([]);
    const [deleting, setDeleting] = useState(false);
    const [confirm, setConfirm] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        api.get('/chats', { signal: controller.signal }).then(({ data }) => setChats(data.chats))
            .catch(() => {
                if (!controller.signal.aborted) setError('Could not load saved chats.');
            });
        return () => controller.abort();
    }, []);

    function title(chat) {
        return chat.participants?.filter(person => person && person._id !== userId)
            .map(person => person.username).join(', ') || 'Saved conversation';
    }

    async function remove() {
        setDeleting(true);
        setError('');
        try {
            await deleteChats(selected);
            setChats(items => items.filter(chat => !selected.includes(chat._id)));
            if (selected.includes(open)) setOpen(null);
            setSelected([]);
            setConfirm(false);
        } catch {
            setError('Could not remove the selected chats.');
        } finally {
            setDeleting(false);
        }
    }

    const conversation = chats?.find(chat => chat._id === open);

    return (
        <main className="rc-shell">
            <header className="rc-header"><Link className="rc-brand" to="/dashboard">← Lobby</Link></header>
            <div className="rc-layout">
                <h1 className="rc-section-title">Saved chats</h1>
                {error && <p className="rc-notice" role="alert">{error}</p>}
                {!chats && !error && <p role="status">Loading saved chats…</p>}
                {chats?.length === 0 && <p>Conversations you save will appear here.</p>}
                {chats?.length > 0 && (
                    <div className="rc-wait-layout">
                        <section className="rc-card rc-history" aria-label="Saved conversations">
                            {chats.map(chat => (
                                <div className="rc-history-row" key={chat._id} data-open={open === chat._id}>
                                    <input type="checkbox" aria-label={`Select ${title(chat)}`} checked={selected.includes(chat._id)}
                                        disabled={deleting || confirm || (selected.length === 100 && !selected.includes(chat._id))}
                                        onChange={event => setSelected(previous => event.target.checked
                                            ? [...previous, chat._id] : previous.filter(id => id !== chat._id))} />
                                    <button className="rc-text" onClick={() => setOpen(chat._id)}>
                                        {title(chat)} <span className="rc-muted">{date(chat.endedAt || chat.createdAt)}</span>
                                    </button>
                                </div>
                            ))}
                            {selected.length > 0 && (
                                <div className="rc-actions">
                                    {confirm ? (
                                        <>
                                            <p>Remove {selected.length} from your saved chats?</p>
                                            <button className="rc-button" disabled={deleting} onClick={remove}>{deleting ? 'Removing…' : 'Remove'}</button>
                                            <button className="rc-text" disabled={deleting} onClick={() => setConfirm(false)}>Cancel</button>
                                        </>
                                    ) : (
                                        <button className="rc-button rc-secondary" onClick={() => setConfirm(true)}>Remove selected</button>
                                    )}
                                </div>
                            )}
                        </section>
                        <section className="rc-card rc-history" aria-label="Saved transcript">
                            {conversation ? (
                                <>
                                    <h2>{title(conversation)}</h2>
                                    {conversation.messages.length === 0 && <p>This chat has no messages.</p>}
                                    <div className="rc-history-messages">
                                        {conversation.messages.map((message, index) => (
                                            <div key={index} className="rc-message" data-mine={message.sender === userId}>
                                                <strong>{message.senderName}</strong><p>{message.text}</p>
                                                <time>{date(message.timestamp)}</time>
                                            </div>
                                        ))}
                                    </div>
                                </>
                            ) : <p>Choose a conversation to read it.</p>}
                        </section>
                    </div>
                )}
            </div>
        </main>
    );
}
