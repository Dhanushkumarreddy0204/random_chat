import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';

export default function Recovery({ setup = false }) {
    const [result, setResult] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    async function submit(event) {
        event.preventDefault();
        const form = Object.fromEntries(new FormData(event.currentTarget));
        if (busy) return;
        setBusy(true);
        setError('');
        try {
            const { data } = await api.post(setup ? '/auth/recovery-code' : '/auth/reset-password', form);
            setResult(setup ? data.code : 'Password updated. Sign in with your new password.');
        } catch (err) {
            setError(err.response?.data?.message || 'Could not complete this request. Please try again.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="rc-shell">
            <div className="rc-layout rc-reading">
                <section className="rc-card">
                    <h1>{setup ? 'Set up recovery' : 'Reset password'}</h1>
                    {result ? <div role="status">
                        {setup && <p>Store this one-time code in your password manager. It replaces any previous code and will only appear once.</p>}
                        <output>{result}</output>
                    </div> : <form onSubmit={submit}>
                        {setup ? <p>Confirm your current password to generate a new backup code. This replaces your previous code.</p> : <>
                            <p>Enter the code you saved from the lobby. Without a saved code, you need your current password to set up recovery.</p>
                            <label>Email<input className="rc-input" name="email" type="email" autoComplete="username" required /></label>
                            <label>Recovery code<input className="rc-input" name="code" autoComplete="off" required /></label>
                        </>}
                        <label>{setup ? 'Current password' : 'New password (at least 8 characters)'}
                            <input className="rc-input" name="password" type="password" required minLength={setup ? 1 : 8}
                                autoComplete={setup ? 'current-password' : 'new-password'} />
                        </label>
                        {error && <p role="alert">{error}</p>}
                        <button className="rc-button" disabled={busy}>{setup ? 'Generate code' : 'Reset password'}</button>
                    </form>}
                    <Link className="rc-text" to={setup ? '/dashboard' : '/login'}>{setup ? 'Back to lobby' : 'Back to sign in'}</Link>
                </section>
            </div>
        </main>
    );
}
