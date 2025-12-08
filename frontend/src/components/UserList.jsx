import './UserList.css';

function UserList({ users, currentUser, onSelectUser, onLogout }) {
  // Filter out current user from the list
  const otherUsers = users.filter(user => user.username !== currentUser.username);

  return (
    <div className="user-list-container">
      <div className="user-list-header">
        <div className="current-user-info">
          <div className="user-avatar">
            {currentUser.username.charAt(0).toUpperCase()}
          </div>
          <div className="user-details">
            <span className="username">{currentUser.username}</span>
            <span className="status">Online</span>
          </div>
        </div>
        <button className="logout-button" onClick={onLogout}>
          Logout
        </button>
      </div>

      <div className="online-users-section">
        <h3>Online Users ({otherUsers.length})</h3>
        
        {otherUsers.length === 0 ? (
          <div className="no-users">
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
                  <span className="user-status">Click to chat</span>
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
