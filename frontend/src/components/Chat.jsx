import { useState, useRef, useEffect } from 'react';
import EmojiPicker from 'emoji-picker-react';
import './Chat.css';

function Chat({ socket, currentUser, selectedUser, onBack }) {
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [livePreviewText, setLivePreviewText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [userStatus, setUserStatus] = useState({ isOnline: false, lastSeen: null });
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [contextMenu, setContextMenu] = useState({ show: false, x: 0, y: 0, messageId: null });
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, livePreviewText]);

  // Load chat history
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await fetch(
          `http://localhost:3000/api/messages/history/${currentUser.username}/${selectedUser.username}`
        );
        const data = await response.json();
        if (data.success) {
          const formattedMessages = data.messages.map(msg => ({
            id: msg._id,
            text: msg.message,
            sender: msg.sender === currentUser.username ? 'user' : 'other',
            senderName: msg.sender,
            timestamp: new Date(msg.timestamp).toLocaleTimeString(),
            status: msg.status,
            deletedForEveryone: msg.deletedForEveryone
          }));
          setMessages(formattedMessages);
        }
      } catch (error) {
        console.error('Error loading chat history:', error);
      }
    };

    loadHistory();
  }, [currentUser.username, selectedUser.username]);

  // Get user status
  useEffect(() => {
    if (socket) {
      socket.emit('get-user-status', selectedUser.username);
      
      socket.on('user-status', (data) => {
        if (data.username === selectedUser.username) {
          setUserStatus({
            isOnline: data.isOnline,
            lastSeen: data.lastSeen
          });
        }
      });
    }
  }, [socket, selectedUser.username]);

  // Mark messages as read when viewing chat
  useEffect(() => {
    if (socket && messages.length > 0) {
      socket.emit('messages-read', {
        from: selectedUser.username,
        to: currentUser.username
      });
    }
  }, [socket, messages, selectedUser.username, currentUser.username]);

  // Listen for incoming messages
  useEffect(() => {
    if (!socket) return;

    const handlePrivateMessage = (data) => {
      if (data.from === selectedUser.username) {
        setLivePreviewText('');
        const newMessage = {
          id: data._id || Date.now(),
          text: data.message,
          sender: 'other',
          senderName: data.from,
          timestamp: data.timestamp || new Date().toLocaleTimeString(),
          status: data.status || 'delivered'
        };
        setMessages(prev => [...prev, newMessage]);

        // Mark as read immediately since chat is open
        socket.emit('messages-read', {
          from: selectedUser.username,
          to: currentUser.username
        });
      }
    };

    const handleTyping = (data) => {
      if (data.from === selectedUser.username) {
        setIsOtherTyping(data.isTyping);
      }
    };

    const handleLivePreview = (data) => {
      if (data.from === selectedUser.username) {
        setLivePreviewText(data.text);
      }
    };

    const handleClearPreview = (data) => {
      if (data.from === selectedUser.username) {
        setLivePreviewText('');
      }
    };

    // Handle message sent confirmation
    const handleMessageSent = (data) => {
      setMessages(prev => prev.map(msg => 
        msg.tempId === data.tempId 
          ? { ...msg, id: data.messageId, status: data.status }
          : msg
      ));
    };

    // Handle delivery confirmation
    const handleMessageDelivered = (data) => {
      setMessages(prev => prev.map(msg =>
        msg.id === data.messageId
          ? { ...msg, status: 'delivered' }
          : msg
      ));
    };

    // Handle read receipt
    const handleReadReceipt = (data) => {
      if (data.from === selectedUser.username) {
        setMessages(prev => prev.map(msg =>
          msg.sender === 'user' && msg.status !== 'read'
            ? { ...msg, status: 'read' }
            : msg
        ));
      }
    };

    // Handle message deletion
    const handleMessageDeleted = (data) => {
      setMessages(prev => prev.map(msg =>
        msg.id === data.messageId
          ? { ...msg, text: 'This message was deleted', deletedForEveryone: true }
          : msg
      ));
    };

    socket.on('private-message', handlePrivateMessage);
    socket.on('user-typing', handleTyping);
    socket.on('live-typing-preview', handleLivePreview);
    socket.on('clear-preview', handleClearPreview);
    socket.on('message-sent', handleMessageSent);
    socket.on('message-delivered', handleMessageDelivered);
    socket.on('messages-read-receipt', handleReadReceipt);
    socket.on('message-deleted', handleMessageDeleted);

    return () => {
      socket.off('private-message', handlePrivateMessage);
      socket.off('user-typing', handleTyping);
      socket.off('live-typing-preview', handleLivePreview);
      socket.off('clear-preview', handleClearPreview);
      socket.off('message-sent', handleMessageSent);
      socket.off('message-delivered', handleMessageDelivered);
      socket.off('messages-read-receipt', handleReadReceipt);
      socket.off('message-deleted', handleMessageDeleted);
    };
  }, [socket, selectedUser, currentUser.username]);

  const handleInputChange = (e) => {
    const newValue = e.target.value;
    setInputValue(newValue);

    if (socket) {
      socket.emit('live-typing-preview', {
        to: selectedUser.username,
        from: currentUser.username,
        text: newValue
      });

      socket.emit('typing', {
        to: selectedUser.username,
        from: currentUser.username,
        isTyping: newValue.length > 0
      });

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing', {
          to: selectedUser.username,
          from: currentUser.username,
          isTyping: false
        });
      }, 2000);
    }
  };

  const handleSendMessage = () => {
    if (inputValue.trim() === '' || !socket) return;

    socket.emit('typing', {
      to: selectedUser.username,
      from: currentUser.username,
      isTyping: false
    });

    socket.emit('clear-preview', {
      to: selectedUser.username,
      from: currentUser.username
    });

    const timestamp = new Date().toLocaleTimeString();
    const tempId = Date.now();

    const userMessage = {
      id: tempId,
      tempId: tempId,
      text: inputValue,
      sender: 'user',
      senderName: currentUser.username,
      timestamp,
      status: 'sent'
    };
    setMessages(prev => [...prev, userMessage]);

    socket.emit('private-message', {
      tempId: tempId,
      to: selectedUser.username,
      from: currentUser.username,
      message: inputValue,
      timestamp
    });

    setInputValue('');
    setShowEmojiPicker(false);
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const onEmojiClick = (emojiData) => {
    setInputValue(prev => prev + emojiData.emoji);
    inputRef.current?.focus();
  };

  const handleContextMenu = (e, messageId, sender) => {
    e.preventDefault();
    setContextMenu({
      show: true,
      x: e.clientX,
      y: e.clientY,
      messageId,
      isMine: sender === 'user'
    });
  };

  const handleDeleteForMe = async () => {
    try {
      await fetch(`http://localhost:3000/api/messages/delete-for-me/${contextMenu.messageId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: currentUser.username })
      });
      setMessages(prev => prev.filter(msg => msg.id !== contextMenu.messageId));
    } catch (error) {
      console.error('Error deleting message:', error);
    }
    setContextMenu({ show: false, x: 0, y: 0, messageId: null });
  };

  const handleDeleteForEveryone = () => {
    socket.emit('delete-for-everyone', {
      messageId: contextMenu.messageId,
      from: currentUser.username,
      to: selectedUser.username
    });
    setMessages(prev => prev.map(msg =>
      msg.id === contextMenu.messageId
        ? { ...msg, text: 'This message was deleted', deletedForEveryone: true }
        : msg
    ));
    setContextMenu({ show: false, x: 0, y: 0, messageId: null });
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      const response = await fetch(
        `http://localhost:3000/api/messages/search?query=${searchQuery}&user1=${currentUser.username}&user2=${selectedUser.username}`
      );
      const data = await response.json();
      if (data.success) {
        const formattedMessages = data.messages.map(msg => ({
          id: msg._id,
          text: msg.message,
          sender: msg.sender === currentUser.username ? 'user' : 'other',
          senderName: msg.sender,
          timestamp: new Date(msg.timestamp).toLocaleTimeString(),
          status: msg.status,
          highlighted: true
        }));
        setMessages(formattedMessages);
      }
    } catch (error) {
      console.error('Error searching:', error);
    }
  };

  const formatLastSeen = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diff = now - d;
    
    if (diff < 60000) return 'just now';
    if (diff < 3600000) return `${Math.floor(diff/60000)} min ago`;
    if (diff < 86400000) return `today at ${d.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
    return d.toLocaleDateString();
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'sent': return '✓';
      case 'delivered': return '✓✓';
      case 'read': return <span className="read-ticks">✓✓</span>;
      default: return '';
    }
  };

  // Close context menu on click outside
  useEffect(() => {
    const handleClick = () => setContextMenu({ show: false, x: 0, y: 0, messageId: null });
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const filteredMessages = messages;

  return (
    <div className="chat-window">
      <div className="chat-window-header">
        <button className="back-button" onClick={onBack}>
          ←
        </button>
        <div className="chat-user-info">
          <div className="user-avatar-small">
            {selectedUser.username.charAt(0).toUpperCase()}
          </div>
          <div className="user-details-header">
            <span className="username-header">{selectedUser.username}</span>
            <span className="user-status-text">
              {userStatus.isOnline ? (
                <span className="online-text">online</span>
              ) : (
                <span className="offline-text">last seen {formatLastSeen(userStatus.lastSeen)}</span>
              )}
            </span>
          </div>
        </div>
        <button className="search-btn" onClick={() => setShowSearch(!showSearch)}>
          🔍
        </button>
      </div>

      {showSearch && (
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button onClick={handleSearch}>Search</button>
          <button onClick={() => { setShowSearch(false); setSearchQuery(''); }}>✕</button>
        </div>
      )}

      <div className="chat-messages">
        {filteredMessages.length === 0 ? (
          <div className="empty-state">
            <p>👋 Start chatting with {selectedUser.username}!</p>
          </div>
        ) : (
          filteredMessages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.sender === 'user' ? 'message-user' : 'message-other'} ${message.highlighted ? 'highlighted' : ''} ${message.deletedForEveryone ? 'deleted-message' : ''}`}
              onContextMenu={(e) => handleContextMenu(e, message.id, message.sender)}
            >
              <div className="message-content">
                <p className={message.deletedForEveryone ? 'deleted-text' : ''}>{message.text}</p>
                <div className="message-meta">
                  <span className="message-time">{message.timestamp}</span>
                  {message.sender === 'user' && (
                    <span className={`message-status ${message.status}`}>
                      {getStatusIcon(message.status)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        
        {livePreviewText && (
          <div className="message message-other message-preview">
            <div className="message-content preview-content">
              <p className="preview-text">{livePreviewText}</p>
              <span className="preview-label">typing...</span>
            </div>
          </div>
        )}
        
        {isOtherTyping && !livePreviewText && (
          <div className="typing-indicator">
            <div className="typing-dots">
              <span></span>
              <span></span>
              <span></span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Context Menu */}
      {contextMenu.show && (
        <div 
          className="context-menu"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button onClick={handleDeleteForMe}>Delete for me</button>
          {contextMenu.isMine && (
            <button onClick={handleDeleteForEveryone}>Delete for everyone</button>
          )}
        </div>
      )}

      {/* Emoji Picker */}
      {showEmojiPicker && (
        <div className="emoji-picker-container">
          <EmojiPicker onEmojiClick={onEmojiClick} theme="dark" />
        </div>
      )}

      <div className="chat-input-container">
        <button 
          className="emoji-btn"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
        >
          😊
        </button>
        <input
          ref={inputRef}
          type="text"
          className="chat-input"
          placeholder={`Message ${selectedUser.username}...`}
          value={inputValue}
          onChange={handleInputChange}
          onKeyPress={handleKeyPress}
        />
        <button
          className="send-button"
          onClick={handleSendMessage}
          disabled={inputValue.trim() === ''}
        >
          ➤
        </button>
      </div>
    </div>
  );
}

export default Chat;
