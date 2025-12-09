import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import Login from './components/Login';
import Register from './components/Register';
import UserList from './components/UserList';
import Chat from './components/chat/Chat';
import Profile from './components/Profile';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [notification, setNotification] = useState(null);
  const [showProfile, setShowProfile] = useState(false);

  // Check for existing user session
  useEffect(() => {
    const savedUser = localStorage.getItem('chatUser');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  // Initialize socket connection when user logs in
  useEffect(() => {
    if (!user) return;

    const socketInstance = io('http://localhost:3000', {
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('Connected to server');
      setIsConnected(true);
      // Announce user joining
      socketInstance.emit('user-join', user);
    });

    socketInstance.on('disconnect', () => {
      console.log('Disconnected from server');
      setIsConnected(false);
    });

    socketInstance.on('online-users', (users) => {
      setOnlineUsers(users);
    });

    socketInstance.on('user-joined', (data) => {
      showNotification(`${data.username} joined the chat`);
    });

    socketInstance.on('user-left', (data) => {
      showNotification(`${data.username} left the chat`);
      // If chatting with this user, go back to user list
      if (selectedUser && selectedUser.username === data.username) {
        setSelectedUser(null);
      }
    });

    // Listen for messages when not in chat window
    socketInstance.on('private-message', (data) => {
      if (!selectedUser || selectedUser.username !== data.from) {
        showNotification(`New message from ${data.from}`);
      }
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [user]);

  const showNotification = (message) => {
    setNotification(message);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleLogin = (userData) => {
    setUser(userData);
  };

  const handleRegister = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('chatUser');
    setUser(null);
    setSelectedUser(null);
    if (socket) {
      socket.disconnect();
    }
    setSocket(null);
  };

  const handleSelectUser = (targetUser) => {
    setSelectedUser(targetUser);
  };

  const handleBackToUserList = () => {
    setSelectedUser(null);
  };

  const handleOpenProfile = () => {
    setShowProfile(true);
  };

  const handleCloseProfile = () => {
    setShowProfile(false);
  };

  // Not logged in - show auth screens
  if (!user) {
    return (
      <>
        {authMode === 'login' ? (
          <Login
            onLogin={handleLogin}
            onSwitchToRegister={() => setAuthMode('register')}
          />
        ) : (
          <Register
            onRegister={handleRegister}
            onSwitchToLogin={() => setAuthMode('login')}
          />
        )}
      </>
    );
  }

  // Logged in - show chat interface
  return (
    <div className="app-container">
      {notification && (
        <div className="notification">
          {notification}
        </div>
      )}

      <div className="connection-badge">
        {isConnected ? ' Connected' : ' Disconnected'}
      </div>

      {selectedUser ? (
        <Chat
          socket={socket}
          currentUser={user}
          selectedUser={selectedUser}
          onBack={handleBackToUserList}
        />
      ) : showProfile ? (
        <Profile
          user={user}
          onBack={handleCloseProfile}
          onLogout={handleLogout}
        />
      ) : (
        <UserList
          users={onlineUsers}
          currentUser={user}
          onSelectUser={handleSelectUser}
          onLogout={handleLogout}
          onOpenProfile={handleOpenProfile}
        />
      )}
    </div>
  );
}

export default App;
