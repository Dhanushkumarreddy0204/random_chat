import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getProfile, removeToken } from '../api/auth';

function Profile() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        async function fetchProfile() {
            try {
                const response = await getProfile();
                setUser(response.data.user);
            } catch (err) {
                setError(err.message || 'Failed to load profile');
                // Redirect to login if unauthorized
                if (err.message?.includes('token') || err.message?.includes('Access denied')) {
                    removeToken();
                    navigate('/login');
                }
            } finally {
                setLoading(false);
            }
        }
        fetchProfile();
    }, [navigate]);

    const handleLogout = () => {
        removeToken();
        navigate('/login');
    };

    if (loading) {
        return (
            <div className="page-wrapper">
                <div className="flex flex-col items-center gap-3">
                    <div className="spinner" style={{ width: '40px', height: '40px', borderWidth: '4px' }}></div>
                    <p style={{ color: 'var(--text-secondary)' }}>Loading profile...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="page-wrapper">
                <div className="card">
                    <div className="alert alert-error">
                        {error}
                    </div>
                    <button onClick={() => navigate('/login')} className="btn btn-primary w-full mt-3">
                        Go to Login
                    </button>
                </div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    // Get first letter of username for avatar
    const avatarLetter = user.username?.charAt(0).toUpperCase() || 'U';

    return (
        <div className="page-wrapper">
            <div className="profile-container">
                <div className="profile-header">
                    <div className="profile-avatar">
                        {avatarLetter}
                    </div>
                    <h1 className="page-title">{user.username}</h1>
                    <p className="page-subtitle">Member since {new Date(user.createdAt).toLocaleDateString()}</p>
                </div>

                <div className="profile-info">
                    <div className="info-row">
                        <span className="info-label">Username</span>
                        <span className="info-value">{user.username}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">Email</span>
                        <span className="info-value">{user.email}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">User ID</span>
                        <span className="info-value">{user.id || user._id}</span>
                    </div>
                    <div className="info-row">
                        <span className="info-label">Account Created</span>
                        <span className="info-value">
                            {new Date(user.createdAt).toLocaleString()}
                        </span>
                    </div>
                </div>

                <div className="flex gap-2">
                    <button className="btn btn-secondary flex-1">
                        Edit Profile
                    </button>
                    <button onClick={handleLogout} className="btn btn-danger flex-1">
                        Logout
                    </button>
                </div>
            </div>
        </div>
    );
}

export default Profile;
