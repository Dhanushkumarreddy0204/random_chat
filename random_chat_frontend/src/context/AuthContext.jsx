import React, { createContext, useState, useContext, useEffect } from 'react';
import { loginUser, getProfile } from '../api/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        const loadUser = async () => {
            const token = localStorage.getItem('token');
            if (token) {
                try {
                    // Verify token and get user data
                    const data = await getProfile();
                    if (data.success) {
                        setUser(data.data.user);
                        setIsAuthenticated(true);
                    } else {
                        handleLogout();
                    }
                } catch (error) {
                    console.error('Auth verification failed:', error);
                    handleLogout();
                }
            } else {
                setLoading(false);
            }
            setLoading(false);
        };

        loadUser();
    }, []);

    const login = async (email, password) => {
        try {
            const data = await loginUser(email, password);
            localStorage.setItem('token', data.data.token);
            setUser(data.data.user);
            setIsAuthenticated(true);

            return { success: true };
        } catch (error) {
            return { success: false, error };
        }
    };

    const logout = () => {
        handleLogout();
    };

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user'); // Clean up legacy
        setUser(null);
        setIsAuthenticated(false);
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, isAuthenticated, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);
