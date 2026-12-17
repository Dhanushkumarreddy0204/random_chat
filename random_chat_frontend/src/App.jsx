import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ChatProvider } from './context/ChatContext';
import PublicRoute from './components/PublicRoute';
import ProtectedRoute from './components/ProtectedRoute';
import ChatGuard from './components/ChatGuard';
import Signup from './pages/Signup';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import WaitingRoom from './pages/WaitingRoom';
import ChatRoom from './pages/ChatRoom';
import SavedChats from './pages/SavedChats';
import EventReports from './pages/EventReports';
import './App.css';

function AppContent() {
  const { user } = useAuth();

  return (
    <SocketProvider key={user?.id || user?._id || 'guest'} user={user}>
      <ChatProvider>
        <Routes>
          {/* Public Routes */}
          <Route path="/signup" element={
            <PublicRoute>
              <Signup />
            </PublicRoute>
          } />
          <Route path="/login" element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } />

          {/* Protected Routes */}
          <Route path="/dashboard" element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          } />

          <Route path="/waiting-room" element={
            <ProtectedRoute>
              <ChatGuard requiredStatus="WAITING">
                <WaitingRoom />
              </ChatGuard>
            </ProtectedRoute>
          } />

          <Route path="/chat/:roomId" element={
            <ProtectedRoute>
              <ChatGuard requiredStatus="CHATTING">
                <ChatRoom />
              </ChatGuard>
            </ProtectedRoute>
          } />

          <Route path="/saved-chats" element={
            <ProtectedRoute>
              <SavedChats />
            </ProtectedRoute>
          } />
          <Route path="/event-reports" element={<ProtectedRoute><EventReports /></ProtectedRoute>} />

          {/* Default Redirects */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/profile" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </ChatProvider>
    </SocketProvider>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
