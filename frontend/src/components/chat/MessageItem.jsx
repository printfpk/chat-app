import { FileIcon, DownloadIcon } from './Icons';
import './MessageItem.css';

function MessageItem({ message, onContextMenu, formatFileSize, downloadFile, getStatusIcon }) {
  const renderFileMessage = () => {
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
              <FileIcon />
            </span>
            <div className="file-info">
              <span className="file-name">{message.fileName}</span>
              <span className="file-size">{formatFileSize(message.fileSize)}</span>
            </div>
            <button 
              className="download-btn"
              onClick={() => downloadFile(message.file, message.fileName)}
            >
              <DownloadIcon />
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
  };

  const renderTextMessage = () => (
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

  return (
    <div
      className={`message ${message.sender === 'user' ? 'message-user' : 'message-other'} ${message.highlighted ? 'highlighted' : ''} ${message.deletedForEveryone ? 'deleted-message' : ''}`}
      onContextMenu={(e) => !message.type && onContextMenu(e, message.id, message.sender)}
    >
      <div className="message-content">
        {message.type === 'file' ? renderFileMessage() : renderTextMessage()}
      </div>
    </div>
  );
}

export default MessageItem;
