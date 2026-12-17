import { Link } from 'react-router-dom';

export default function Policy({ privacy }) {
    return (
        <main className="rc-shell">
            <div className="rc-layout rc-reading">
                <article className="rc-card">
                    <h1>{privacy ? 'Privacy policy' : 'Terms of use'}</h1>
                    {privacy ? <>
                        <h2>Account and device</h2>
                        <p>Random Chat stores your username, email, password hash and any recovery code hash. This browser keeps a sign-in token in local storage until you sign out or clear it.</p>
                        <h2>Conversations</h2>
                        <p>Participants see your username and messages. Messages are stored on the server. Unsaved conversations are scheduled to expire after 24 hours. Removing a saved chat removes your copy. Other participants can keep their own copies.</p>
                        <h2>Safety and operations</h2>
                        <p>The service stores blocks, reports and request logs. Moderators can review reported usernames and reasons. Avoid sharing sensitive information.</p>
                    </> : <>
                        <h2>Respect other participants</h2>
                        <p>Do not harass, threaten, impersonate or spam anyone. Do not share another person's private information or illegal content.</p>
                        <h2>Stay in control</h2>
                        <p>Keep your password and recovery code private. Other participants may save messages. Use Exit to leave, Report to flag abuse or Block to prevent future matches.</p>
                    </>}
                    <Link className="rc-text" to="/signup">Back to sign up</Link>
                </article>
            </div>
        </main>
    );
}
