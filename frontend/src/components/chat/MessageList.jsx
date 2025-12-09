import { useRef, useEffect } from 'react';
import MessageItem from './MessageItem';
import './MessageList.css';

function MessageList({ 
  messages, 
  selectedUser, 
  livePreviewText, 
  isOtherTyping, 
  onContextMenu,
  formatFileSize,
  downloadFile,
  getStatusIcon
}) {
  const messagesEndRef = useRef(null);

  // Auto scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, livePreviewText]);

  return (
    <div className="chat-messages">
      {messages.length === 0 ? (
        <div className="empty-state">
          <p>👋 Start chatting with {selectedUser.username}!</p>
        </div>
      ) : (
        messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            onContextMenu={onContextMenu}
            formatFileSize={formatFileSize}
            downloadFile={downloadFile}
            getStatusIcon={getStatusIcon}
          />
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
  );
}

export default MessageList;
