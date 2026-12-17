import { Navigate, useParams } from 'react-router-dom';
import { useChat } from '../context/ChatContext';

export default function ChatGuard({ children, requiredStatus }) {
    const { roomId } = useParams();
    const { chat, ready, connectionError } = useChat();

    if (requiredStatus === 'WAITING' && ['WAITING', 'TIMEOUT'].includes(chat.status)) return children;
    if (requiredStatus === 'CHATTING' && ['CHATTING', 'ENDED'].includes(chat.status) && chat.roomId === roomId) return children;
    if (connectionError) return <Navigate to="/dashboard" replace />;
    if (!ready) return <main className="rc-shell rc-loading" role="status">Connecting to chat…</main>;
    return <Navigate to={chat.status === 'CHATTING' ? `/chat/${chat.roomId}` : '/dashboard'} replace />;
}
