import './UserList.css';

// Icons
const ProfileIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
    <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.31 0-10 1.66-10 5v3h20v-3c0-3.34-6.69-5-10-5z"/>
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
    <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
  </svg>
);

const SearchIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
    <path d="M15.5 14h-.79l-.28-.27C15.41 12.59 16 11.11 16 9.5 16 5.91 13.09 3 9.5 3S3 5.91 3 9.5 5.91 16 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>
  </svg>
);

function UserList({ users, currentUser, onSelectUser, onLogout, onOpenProfile }) {
  // Filter out current user from the list
  const otherUsers = users.filter(user => user.username !== currentUser.username);

  return (
    <div className="user-list-container">
      <div className="user-list-header">
        <div className="header-left">
          <div className="current-user-avatar" onClick={onOpenProfile}>
            {currentUser.username.charAt(0).toUpperCase()}
          </div>
          <span className="app-title">Chats</span>
        </div>
        <div className="header-actions">
          <button className="icon-btn" onClick={onOpenProfile} title="Profile">
            <ProfileIcon />
          </button>
          <button className="icon-btn logout-btn" onClick={onLogout} title="Logout">
            <LogoutIcon />
          </button>
        </div>
      </div>

      <div className="search-box">
        <SearchIcon />
        <input type="text" placeholder="Search or start new chat" />
      </div>

      <div className="online-users-section">
        <div className="section-header">
          <span>Online</span>
          <span className="user-count">{otherUsers.length}</span>
        </div>
        
        {otherUsers.length === 0 ? (
          <div className="no-users">
            <div className="no-users-icon">
              <svg viewBox="0 0 24 24" width="60" height="60" fill="#8696a0">
                <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.31 0-10 1.66-10 5v3h20v-3c0-3.34-6.69-5-10-5z"/>
              </svg>
            </div>
            <p>No other users online</p>
            <span>Wait for someone to join!</span>
          </div>
        ) : (
          <ul className="users-list">
            {otherUsers.map((user) => (
              <li
                key={user.id}
                className="user-item"
                onClick={() => onSelectUser(user)}
              >
                <div className="user-avatar">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="user-info">
                  <span className="user-name">{user.username}</span>
                  <span className="user-status">Tap to chat</span>
                </div>
                <div className="online-indicator"></div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default UserList;
