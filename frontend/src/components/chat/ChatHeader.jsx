import { BackIcon, PhoneIcon, VideoIcon, SearchIcon } from './Icons';
import './ChatHeader.css';

function ChatHeader({ 
  selectedUser, 
  userStatus, 
  onBack, 
  onStartCall, 
  showSearch, 
  onToggleSearch,
  searchQuery,
  onSearchQueryChange,
  onSearch
}) {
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

  return (
    <>
      <div className="chat-window-header">
        <button className="back-button" onClick={onBack}>
          <BackIcon />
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
          <button className="call-btn" onClick={() => onStartCall('audio')} title="Voice Call">
            <PhoneIcon />
          </button>
          <button className="call-btn" onClick={() => onStartCall('video')} title="Video Call">
            <VideoIcon />
          </button>
          <button className="search-btn" onClick={onToggleSearch}>
            <SearchIcon />
          </button>
        </div>
      </div>

      {showSearch && (
        <div className="search-bar">
          <input
            type="text"
            placeholder="Search messages..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && onSearch()}
          />
          <button onClick={onSearch}>Search</button>
          <button onClick={() => { onToggleSearch(); onSearchQueryChange(''); }}>✕</button>
        </div>
      )}
    </>
  );
}

export default ChatHeader;
