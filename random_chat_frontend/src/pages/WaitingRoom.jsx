import { useEffect, useState } from 'react';
import { useChat } from '../context/ChatContext';
import PairFlip from '../components/PairFlip';

const sizes = { DUO: 2, TRIO: 3, GROUP: 4 };

export default function WaitingRoom() {
    const { chat, ready, connected, busy, leaveQueue, retryQueue } = useChat();
    const [now, setNow] = useState(Date.now);
    const [error, setError] = useState('');
    const timedOut = chat.status === 'TIMEOUT';
    const elapsed = Math.min(60, Math.max(0, Math.floor((now - chat.startedAt) / 1000) || 0));
    const size = sizes[chat.type];

    useEffect(() => {
        if (timedOut) return;
        const timer = window.setInterval(() => setNow(Date.now()), 300);
        return () => window.clearInterval(timer);
    }, [timedOut]);

    async function perform(action) {
        setError('');
        const result = await action();
        if (!result.success) setError(result.message);
    }

    return (
        <main className="rc-shell">
            <header className="rc-header"><div className="rc-brand"><img src="/logo.png" alt="" />Random Chat</div></header>
            <div className="rc-layout rc-wait-layout">
                <section className="rc-card rc-search">
                    <span className="rc-status" role="status" data-online={connected}>{connected ? 'Connected' : 'Reconnecting'}</span>
                    <p className="rc-overline">{chat.event?.name || `${size}-person chat`}</p>
                    <h1>{timedOut ? 'No match this time' : 'Finding your match'}</h1>
                    <p>{timedOut ? 'Try another round or head back to the lobby.' : 'You’ll enter the chat automatically when your room is ready.'}</p>
                    {!timedOut && (
                        <div className="rc-wait-stats">
                            <div><strong>{Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}</strong><span>Elapsed wait</span></div>
                            <div><strong>{chat.count}</strong><span>In your queue</span></div>
                        </div>
                    )}
                    {error && <p className="rc-notice" role="alert">{error}</p>}
                    <div className="rc-actions">
                        {timedOut && <button className="rc-button" disabled={!ready || busy} onClick={() => perform(retryQueue)}>Try again</button>}
                        <button className="rc-button rc-secondary" disabled={busy} onClick={() => perform(leaveQueue)}>
                            {timedOut ? 'Back to lobby' : 'Cancel search'}
                        </button>
                    </div>
                </section>
                <PairFlip />
            </div>
        </main>
    );
}
