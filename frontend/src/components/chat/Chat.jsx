import { useState, useRef, useEffect } from 'react';
import ChatHeader from './ChatHeader';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import CallOverlay from './CallOverlay';
import ContextMenu from './ContextMenu';
import './Chat.css';
import './ChatHeader.css';
import './MessageList.css';
import './MessageItem.css';
import './MessageInput.css';
import './CallOverlay.css';
import './ContextMenu.css';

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
  const [callState, setCallState] = useState(null);
  const [callType, setCallType] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  
  const typingTimeoutRef = useRef(null);
  const peerConnectionRef = useRef(null);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);

  const ICE_SERVERS = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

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

  // Listen for incoming messages and events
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

    const handleMessageSent = (data) => {
      setMessages(prev => prev.map(msg => 
        msg.tempId === data.tempId 
          ? { ...msg, id: data.messageId, status: data.status }
          : msg
      ));
    };

    const handleMessageDelivered = (data) => {
      setMessages(prev => prev.map(msg =>
        msg.id === data.messageId
          ? { ...msg, status: 'delivered' }
          : msg
      ));
    };

    const handleReadReceipt = (data) => {
      if (data.from === selectedUser.username) {
        setMessages(prev => prev.map(msg =>
          msg.sender === 'user' && msg.status !== 'read'
            ? { ...msg, status: 'read' }
            : msg
        ));
      }
    };

    const handleMessageDeleted = (data) => {
      setMessages(prev => prev.map(msg =>
        msg.id === data.messageId
          ? { ...msg, text: 'This message was deleted', deletedForEveryone: true }
          : msg
      ));
    };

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

    const handleIncomingCall = async (data) => {
      if (data.from === selectedUser.username) {
        setCallState('incoming');
        setCallType(data.callType);
        peerConnectionRef.current = { pendingOffer: data.offer };
      }
    };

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

    const handleCallEnded = () => {
      endCall();
    };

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

  // Close context menu on click outside
  useEffect(() => {
    const handleClick = () => setContextMenu({ show: false, x: 0, y: 0, messageId: null });
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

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
  };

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

  const getStatusIcon = (status) => {
    switch (status) {
      case 'sent': return '✓';
      case 'delivered': return '✓✓';
      case 'read': return <span className="read-ticks">✓✓</span>;
      default: return '';
    }
  };

  return (
    <div className="chat-window">
      <CallOverlay
        callState={callState}
        callType={callType}
        selectedUser={selectedUser}
        localVideoRef={localVideoRef}
        remoteVideoRef={remoteVideoRef}
        onAcceptCall={acceptCall}
        onRejectCall={rejectCall}
        onEndCall={endCall}
      />

      <ChatHeader
        selectedUser={selectedUser}
        userStatus={userStatus}
        onBack={onBack}
        onStartCall={startCall}
        showSearch={showSearch}
        onToggleSearch={() => setShowSearch(!showSearch)}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearch={handleSearch}
      />

      <MessageList
        messages={messages}
        selectedUser={selectedUser}
        livePreviewText={livePreviewText}
        isOtherTyping={isOtherTyping}
        onContextMenu={handleContextMenu}
        formatFileSize={formatFileSize}
        downloadFile={downloadFile}
        getStatusIcon={getStatusIcon}
      />

      <ContextMenu
        show={contextMenu.show}
        x={contextMenu.x}
        y={contextMenu.y}
        isMine={contextMenu.isMine}
        onDeleteForMe={handleDeleteForMe}
        onDeleteForEveryone={handleDeleteForEveryone}
        onClose={() => setContextMenu({ show: false, x: 0, y: 0, messageId: null })}
      />

      <MessageInput
        inputValue={inputValue}
        onInputChange={handleInputChange}
        onSendMessage={handleSendMessage}
        onKeyPress={handleKeyPress}
        selectedUser={selectedUser}
        showEmojiPicker={showEmojiPicker}
        onToggleEmojiPicker={() => setShowEmojiPicker(!showEmojiPicker)}
        onEmojiClick={onEmojiClick}
        onFileSelect={handleFileSelect}
      />
    </div>
  );
}

export default Chat;
