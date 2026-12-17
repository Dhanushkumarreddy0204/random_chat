import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

import { SocketContext } from './hooks';

export function SocketProvider({ user, children }) {
    const [socket, setSocket] = useState(null);
    const [connected, setConnected] = useState(false);
    const [connectionError, setConnectionError] = useState('');
    const userId = user?.id || user?._id;

    useEffect(() => {
        if (!userId) return;
        const connection = io(import.meta.env.VITE_SOCKET_URL || window.location.origin, {
            auth: callback => callback({ token: localStorage.getItem('token') }),
            transports: ['websocket']
        });
        connection.on('connect', () => {
            setSocket(connection);
            setConnectionError('');
            setConnected(true);
        });
        connection.on('disconnect', () => setConnected(false));
        connection.on('connect_error', error => {
            setConnected(false);
            setConnectionError(connection.active ? 'Chat connection interrupted.' : error.message);
        });
        return () => {
            connection.disconnect();
            setSocket(null);
            setConnected(false);
            setConnectionError('');
        };
    }, [userId]);

    return (
        <SocketContext.Provider value={{ socket, connected, connectionError }}>
            {children}
        </SocketContext.Provider>
    );
}
