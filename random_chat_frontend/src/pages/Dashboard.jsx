import api from '../api/axios';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/hooks';
import { useChat } from '../context/hooks';

const modes = [
    { type: 'DUO', name: 'Duo', size: '2 people', icon: 'forum', description: 'A one-to-one conversation with someone new.' },
    { type: 'TRIO', name: 'Trio', size: '3 people', icon: 'groups_3', description: 'A small circle with room for another perspective.' },
    { type: 'GROUP', name: 'Group', size: '4 people', icon: 'diversity_3', description: 'Meet three people in a shared text room.' }
];

export default function Dashboard() {
    const { user, logout } = useAuth();
    const { joinQueue, ready, busy, connectionError } = useChat();
    const [code, setCode] = useState('');
    const [error, setError] = useState('');

    const [eventsEnabled, setEventsEnabled] = useState(false);
    useEffect(() => {
        api.get('/health').then(({ data }) => setEventsEnabled(data.eventsEnabled)).catch(() => setEventsEnabled(false));
    }, []);

    async function start(type, inviteCode) {
        setError('');
        const result = await joinQueue(type, inviteCode);
        if (!result.success) setError(result.message);
    }

    return (
        <main className="rc-shell">
            <header className="rc-header">
                <Link to="/dashboard" className="rc-brand"><img src="/logo.png" alt="" />Random Chat</Link>
                <nav aria-label="Account">
                    <Link to="/saved-chats">Saved chats</Link>
                    {user.canModerate && <Link to="/event-reports">Reports</Link>}
                    <button className="rc-text" onClick={logout}>Sign out</button>
                </nav>
            </header>
            <div className="rc-layout">
                <section className="rc-hero">
                    <div>
                        <p className="rc-overline">Hi, {user.username}</p>
                        <h1>Meet someone<br /> new today.</h1>
                        <p>Choose a room size and start a live text conversation.</p>
                    </div>
                    <span className="rc-status" role="status" data-online={ready}>{ready ? 'Connected' : 'Connecting'}</span>
                    <div className="rc-hero-art" aria-hidden="true"><i /><i /><i /></div>
                </section>
                {(connectionError || error) && <p className="rc-notice" role="alert">{error || connectionError}</p>}
                <h2 className="rc-section-title">Choose a chat</h2>
                <div className="rc-mode-grid">
                    {modes.map(mode => (
                        <article className="rc-card rc-mode" key={mode.type}>
                            <span className="material-symbols-outlined rc-icon" aria-hidden="true">{mode.icon}</span>
                            <div><h3>{mode.name}</h3><span className="rc-muted">{mode.size}</span></div>
                            <p>{mode.description}</p>
                            <button className="rc-button rc-secondary" disabled={!ready || busy} onClick={() => start(mode.type)}>
                                Join {mode.name} <span aria-hidden="true">↗</span>
                            </button>
                        </article>
                    ))}
                </div>
                {eventsEnabled && <section className="rc-card rc-event">
                    <div><h2>Join an event</h2><p>Enter a code from your organizer to meet someone at the same event.</p></div>
                    <form onSubmit={e => { e.preventDefault(); start('DUO', code.trim()); }}>
                        <input className="rc-input" aria-label="Event code" placeholder="Event code" value={code}
                            onChange={e => setCode(e.target.value)} maxLength={128} autoComplete="off" />
                        <button className="rc-button" disabled={!ready || busy || !code.trim()}>Join event</button>
                    </form>
                </section>}
                <section className="rc-card rc-event">
                    <div><h2>Account recovery</h2><p>Save a one-time code now in case you forget your password.</p></div>
                    <Link className="rc-button rc-secondary" to="/backup">Set up recovery</Link>
                </section>
            </div>
        </main>
    );
}
