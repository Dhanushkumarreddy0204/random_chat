import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function EventReports() {
    const [reports, setReports] = useState(null);
    const [error, setError] = useState('');
    const [pending, setPending] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        api.get('/chats/reports', { signal: controller.signal })
            .then(({ data }) => setReports(data.reports))
            .catch(() => {
                if (!controller.signal.aborted) setError('Could not open event reports.');
            });
        return () => controller.abort();
    }, []);

    async function resolve(id) {
        setError('');
        setPending(id);
        try {
            await api.post(`/chats/reports/${id}/resolve`);
            setReports(current => current.filter(report => report._id !== id));
        } catch {
            setError('Could not resolve this report.');
        } finally {
            setPending('');
        }
    }

    return (
        <main className="rc-shell">
            <header className="rc-header"><Link className="rc-brand" to="/dashboard">← Lobby</Link></header>
            <div className="rc-layout">
                <h1 className="rc-section-title">Moderation reports</h1>
                {error && <p className="rc-notice" role="alert">{error}</p>}
                {!error && !reports && <p role="status">Loading reports…</p>}
                {reports?.length === 0 && <p>No open reports.</p>}
                {reports?.map(report => (
                    <article className="rc-card rc-report" key={report._id}>
                        <div><h2>{report.target?.username || 'Participant'} · {report.reason}</h2>
                            <p>{report.event ? 'Event chat' : 'Public chat'} · {new Date(report.createdAt).toLocaleString()}</p></div>
                        <button className="rc-button rc-secondary" disabled={Boolean(pending)} onClick={() => resolve(report._id)}>
                            {pending === report._id ? 'Saving…' : 'Resolve report'}
                        </button>
                    </article>
                ))}
            </div>
        </main>
    );
}
