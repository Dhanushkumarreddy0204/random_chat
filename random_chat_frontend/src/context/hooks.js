import { createContext, useContext } from 'react';

export const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export const SocketContext = createContext({ socket: null, connected: false, connectionError: '' });
export const useSocket = () => useContext(SocketContext).socket;
export const useIsSocketConnected = () => useContext(SocketContext).connected;
export const useSocketStatus = () => useContext(SocketContext);

export const ChatContext = createContext(null);
export const useChat = () => useContext(ChatContext);
