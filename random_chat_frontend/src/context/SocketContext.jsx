import { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext({ socket: null, connected: false, connectionError: '' });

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
            setConnectionError('');
            setConnected(true);
        });
        connection.on('disconnect', () => setConnected(false));
        connection.on('connect_error', error => {
            setConnected(false);
            setConnectionError(connection.active ? 'Chat connection interrupted.' : error.message);
        });
        setSocket(connection);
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

export const useSocket = () => useContext(SocketContext).socket;
export const useIsSocketConnected = () => useContext(SocketContext).connected;
export const useSocketStatus = () => useContext(SocketContext);
