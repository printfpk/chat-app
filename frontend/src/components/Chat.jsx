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
  
  // Call states
  const [callState, setCallState] = useState(null); // null, 'calling', 'incoming', 'connected'
  const [callType, setCallType] = useState(null); // 'audio' or 'video'
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const inputRef = useRef(null);
  const fileInputRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const ICE_SERVERS = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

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

    // Handle file receive
    const handleReceiveFile = (data) => {
      if (data.from === selectedUser.username) {
        const newMessage = {
          id: Date.now(),
          type: 'file',
          file: data.file,
          fileName: data.fileName,
          fileType: data.fileType,
          fileSize: data.fileSize,
          sender: 'other',
          senderName: data.from,
          timestamp: data.timestamp
        };
        setMessages(prev => [...prev, newMessage]);
      }
    };

    // Handle incoming call
    const handleIncomingCall = async (data) => {
      if (data.from === selectedUser.username) {
        setCallState('incoming');
        setCallType(data.callType);
        peerConnectionRef.current = { pendingOffer: data.offer };
      }
    };

    // Handle call answered
    const handleCallAnswered = async (data) => {
      if (peerConnectionRef.current && data.answer) {
        try {
          await peerConnectionRef.current.setRemoteDescription(
            new RTCSessionDescription(data.answer)
          );
          setCallState('connected');
        } catch (err) {
          console.error('Error setting remote description:', err);
        }
      }
    };

    // Handle ICE candidate
    const handleIceCandidate = async (data) => {
      if (peerConnectionRef.current && data.candidate) {
        try {
          await peerConnectionRef.current.addIceCandidate(
            new RTCIceCandidate(data.candidate)
          );
        } catch (err) {
          console.error('Error adding ICE candidate:', err);
        }
      }
    };

    // Handle call ended
    const handleCallEnded = () => {
      endCall();
    };

    // Handle call rejected
    const handleCallRejected = () => {
      endCall();
      alert('Call was rejected');
    };

    socket.on('private-message', handlePrivateMessage);
    socket.on('user-typing', handleTyping);
    socket.on('live-typing-preview', handleLivePreview);
    socket.on('clear-preview', handleClearPreview);
    socket.on('message-sent', handleMessageSent);
    socket.on('message-delivered', handleMessageDelivered);
    socket.on('messages-read-receipt', handleReadReceipt);
    socket.on('message-deleted', handleMessageDeleted);
    socket.on('receive-file', handleReceiveFile);
    socket.on('incoming-call', handleIncomingCall);
    socket.on('call-answered', handleCallAnswered);
    socket.on('ice-candidate', handleIceCandidate);
    socket.on('call-ended', handleCallEnded);
    socket.on('call-rejected', handleCallRejected);

    return () => {
      socket.off('private-message', handlePrivateMessage);
      socket.off('user-typing', handleTyping);
      socket.off('live-typing-preview', handleLivePreview);
      socket.off('clear-preview', handleClearPreview);
      socket.off('message-sent', handleMessageSent);
      socket.off('message-delivered', handleMessageDelivered);
      socket.off('messages-read-receipt', handleReadReceipt);
      socket.off('message-deleted', handleMessageDeleted);
      socket.off('receive-file', handleReceiveFile);
      socket.off('incoming-call', handleIncomingCall);
      socket.off('call-answered', handleCallAnswered);
      socket.off('ice-candidate', handleIceCandidate);
      socket.off('call-ended', handleCallEnded);
      socket.off('call-rejected', handleCallRejected);
    };
  }, [socket, selectedUser, currentUser.username]);

  // Update video elements when streams change
  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
  }, [localStream]);

  useEffect(() => {
    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }
  }, [remoteStream]);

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

  // File handling
  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 25 * 1024 * 1024) {
      alert('File size must be less than 25MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const fileData = reader.result;
      const newMessage = {
        id: Date.now(),
        type: 'file',
        file: fileData,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
        sender: 'user',
        senderName: currentUser.username,
        timestamp: new Date().toLocaleTimeString(),
        status: 'sending'
      };
      setMessages(prev => [...prev, newMessage]);

      socket.emit('send-file', {
        to: selectedUser.username,
        from: currentUser.username,
        file: fileData,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const downloadFile = (file, fileName) => {
    const link = document.createElement('a');
    link.href = file;
    link.download = fileName;
    link.click();
  };

  // Call functions
  const startCall = async (type) => {
    try {
      setCallType(type);
      setCallState('calling');

      const stream = await navigator.mediaDevices.getUserMedia({
        video: type === 'video',
        audio: true
      });
      setLocalStream(stream);

      const pc = new RTCPeerConnection(ICE_SERVERS);
      peerConnectionRef.current = pc;

      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });

      pc.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('ice-candidate', {
            to: selectedUser.username,
            candidate: event.candidate
          });
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      socket.emit('call-user', {
        to: selectedUser.username,
        from: currentUser.username,
        offer: offer,
        callType: type
      });
    } catch (err) {
      console.error('Error starting call:', err);
      alert('Could not access camera/microphone');
      setCallState(null);
      setCallType(null);
    }
  };

  const acceptCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video',
        audio: true
      });
      setLocalStream(stream);

      const pc = new RTCPeerConnection(ICE_SERVERS);
      const pendingOffer = peerConnectionRef.current?.pendingOffer;
      peerConnectionRef.current = pc;

      stream.getTracks().forEach(track => {
        pc.addTrack(track, stream);
      });

      pc.ontrack = (event) => {
        setRemoteStream(event.streams[0]);
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('ice-candidate', {
            to: selectedUser.username,
            candidate: event.candidate
          });
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(pendingOffer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      socket.emit('call-answer', {
        to: selectedUser.username,
        from: currentUser.username,
        answer: answer
      });

      setCallState('connected');
    } catch (err) {
      console.error('Error accepting call:', err);
      alert('Could not access camera/microphone');
      rejectCall();
    }
  };

  const rejectCall = () => {
    socket.emit('reject-call', {
      to: selectedUser.username,
      from: currentUser.username
    });
    setCallState(null);
    setCallType(null);
  };

  const endCall = () => {
    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
    if (peerConnectionRef.current && peerConnectionRef.current.close) {
      peerConnectionRef.current.close();
    }
    
    socket.emit('end-call', { to: selectedUser.username });
    
    setLocalStream(null);
    setRemoteStream(null);
    setCallState(null);
    setCallType(null);
    peerConnectionRef.current = null;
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

  const renderMessage = (message) => {
    if (message.type === 'file') {
      const isImage = message.fileType?.startsWith('image/');
      return (
        <div className="file-message">
          {isImage ? (
            <img 
              src={message.file} 
              alt={message.fileName}
              className="message-image"
              onClick={() => window.open(message.file, '_blank')}
            />
          ) : (
            <div className="file-attachment">
              <span className="file-icon">
                <svg viewBox="0 0 24 24" width="24" height="24" fill="white"><path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm4 18H6V4h7v5h5v11z"/></svg>
              </span>
              <div className="file-info">
                <span className="file-name">{message.fileName}</span>
                <span className="file-size">{formatFileSize(message.fileSize)}</span>
              </div>
              <button 
                className="download-btn"
                onClick={() => downloadFile(message.file, message.fileName)}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z"/></svg>
              </button>
            </div>
          )}
          <div className="message-meta">
            <span className="message-time">{message.timestamp}</span>
            {message.sender === 'user' && (
              <span className={`message-status ${message.status}`}>
                {getStatusIcon(message.status)}
              </span>
            )}
          </div>
        </div>
      );
    }

    return (
      <>
        <p className={message.deletedForEveryone ? 'deleted-text' : ''}>{message.text}</p>
        <div className="message-meta">
          <span className="message-time">{message.timestamp}</span>
          {message.sender === 'user' && (
            <span className={`message-status ${message.status}`}>
              {getStatusIcon(message.status)}
            </span>
          )}
        </div>
      </>
    );
  };

  return (
    <div className="chat-window">
      {/* Call UI Overlay */}
      {callState && (
        <div className="call-overlay">
          <div className="call-container">
            {callState === 'incoming' && (
              <div className="incoming-call">
                <div className="caller-avatar">
                  {selectedUser.username.charAt(0).toUpperCase()}
                </div>
                <h3>{selectedUser.username}</h3>
                <p>Incoming {callType} call...</p>
                <div className="call-actions">
                  <button className="accept-call" onClick={acceptCall}>
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
                  </button>
                  <button className="reject-call" onClick={rejectCall}>
                    <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>
                  </button>
                </div>
              </div>
            )}

            {callState === 'calling' && (
              <div className="calling">
                <div className="caller-avatar">
                  {selectedUser.username.charAt(0).toUpperCase()}
                </div>
                <h3>Calling {selectedUser.username}...</h3>
                <button className="end-call" onClick={endCall}>
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>
                </button>
              </div>
            )}

            {callState === 'connected' && (
              <div className="connected-call">
                <div className="video-container">
                  {callType === 'video' && (
                    <>
                      <video 
                        ref={remoteVideoRef} 
                        autoPlay 
                        playsInline
                        className="remote-video"
                      />
                      <video 
                        ref={localVideoRef} 
                        autoPlay 
                        playsInline 
                        muted
                        className="local-video"
                      />
                    </>
                  )}
                  {callType === 'audio' && (
                    <div className="audio-call-ui">
                      <div className="caller-avatar large">
                        {selectedUser.username.charAt(0).toUpperCase()}
                      </div>
                      <h3>{selectedUser.username}</h3>
                      <p>Call connected</p>
                      <audio ref={remoteVideoRef} autoPlay />
                    </div>
                  )}
                </div>
                <button className="end-call" onClick={endCall}>
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="currentColor"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/></svg>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="chat-window-header">
        <button className="back-button" onClick={onBack}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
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
        <div className="header-actions">
          <button className="call-btn" onClick={() => startCall('audio')} title="Voice Call">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M20.01 15.38c-1.23 0-2.42-.2-3.53-.56a.977.977 0 0 0-1.01.24l-1.57 1.97c-2.83-1.35-5.48-3.9-6.89-6.83l1.95-1.66c.27-.28.35-.67.24-1.02-.37-1.11-.56-2.3-.56-3.53 0-.54-.45-.99-.99-.99H4.19C3.65 3 3 3.24 3 3.99 3 13.28 10.73 21 20.01 21c.71 0 .99-.63.99-1.18v-3.45c0-.54-.45-.99-.99-.99z"/></svg>
          </button>
          <button className="call-btn" onClick={() => startCall('video')} title="Video Call">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z"/></svg>
          </button>
          <button className="search-btn" onClick={() => setShowSearch(!showSearch)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M15.5 14h-.79l-.28-.27a6.5 6.5 0 0 0 1.48-5.34c-.47-2.78-2.79-5-5.59-5.34a6.505 6.505 0 0 0-7.27 7.27c.34 2.8 2.56 5.12 5.34 5.59a6.5 6.5 0 0 0 5.34-1.48l.27.28v.79l4.25 4.25c.41.41 1.08.41 1.49 0 .41-.41.41-1.08 0-1.49L15.5 14zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
          </button>
        </div>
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
          messages.map((message) => (
            <div
              key={message.id}
              className={`message ${message.sender === 'user' ? 'message-user' : 'message-other'} ${message.highlighted ? 'highlighted' : ''} ${message.deletedForEveryone ? 'deleted-message' : ''}`}
              onContextMenu={(e) => !message.type && handleContextMenu(e, message.id, message.sender)}
            >
              <div className="message-content">
                {renderMessage(message)}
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

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleFileSelect}
        accept="image/*,.pdf,.doc,.docx,.txt,.zip,.rar"
      />

      <div className="chat-input-container">
        <button 
          className="emoji-btn"
          onClick={() => setShowEmojiPicker(!showEmojiPicker)}
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
        </button>
        <button 
          className="attach-btn"
          onClick={() => fileInputRef.current?.click()}
          title="Send file or image"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M16.5 6v11.5c0 2.21-1.79 4-4 4s-4-1.79-4-4V5a2.5 2.5 0 0 1 5 0v10.5c0 .55-.45 1-1 1s-1-.45-1-1V6H10v9.5a2.5 2.5 0 0 0 5 0V5c0-2.21-1.79-4-4-4S7 2.79 7 5v12.5c0 3.04 2.46 5.5 5.5 5.5s5.5-2.46 5.5-5.5V6h-1.5z"/></svg>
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
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
        </button>
      </div>
    </div>
  );
}

export default Chat;
