import React, { useState, useEffect } from 'react';
import { loginUser, getProfile } from '../api/auth';

import { AuthContext } from './hooks';

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        setIsAuthenticated(false);
    };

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
                        logout();
                    }
                } catch (error) {
                    console.error('Auth verification failed:', error);
                    logout();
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

    return (
        <AuthContext.Provider value={{ user, login, logout, isAuthenticated, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
