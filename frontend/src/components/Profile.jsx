import React, { useState, useRef, useEffect } from 'react';
import './Profile.css';

// Icons
const BackIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
    <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/>
  </svg>
);

const CameraIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
    <path d="M12 12c-2.76 0-5-2.24-5-5s2.24-5 5-5 5 2.24 5 5-2.24 5-5 5zm0 2c3.31 0 10 1.66 10 5v3H2v-3c0-3.34 6.69-5 10-5z"/>
  </svg>
);

const EditIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="white">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34c-.39-.39-1.02-.39-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#00a884">
    <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
  </svg>
);

const CloseIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
  </svg>
);

const PersonIcon = () => (
  <svg viewBox="0 0 24 24" width="80" height="80" fill="#8696a0">
    <path d="M12 12c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm0 2c-3.31 0-10 1.66-10 5v3h20v-3c0-3.34-6.69-5-10-5z"/>
  </svg>
);

const KeyIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
    <path d="M12.65 10C11.83 7.67 9.61 6 7 6c-3.31 0-6 2.69-6 6s2.69 6 6 6c2.61 0 4.83-1.67 5.65-4H17v4h4v-4h2v-4H12.65zM7 14c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
  </svg>
);

const NotificationIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
    <path d="M12 22c1.1 0 2-.9 2-2h-4c0 1.1.89 2 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z"/>
  </svg>
);

const PrivacyIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
    <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z"/>
  </svg>
);

const BlockIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zM4 12c0-4.42 3.58-8 8-8 1.85 0 3.55.63 4.9 1.69L5.69 16.9C4.63 15.55 4 13.85 4 12zm8 8c-1.85 0-3.55-.63-4.9-1.69L18.31 7.1C19.37 8.45 20 10.15 20 12c0 4.42-3.58 8-8 8z"/>
  </svg>
);

const ThemeIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#8696a0">
    <path d="M12 3c-4.97 0-9 4.03-9 9s4.03 9 9 9c.83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4C8.67 8 8 7.33 8 6.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
  </svg>
);

const DeleteIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="#f15c6d">
    <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
  </svg>
);

const LogoutIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="#f15c6d">
    <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z"/>
  </svg>
);

const Profile = ({ user, onBack, onLogout }) => {
  const [activeSection, setActiveSection] = useState('main');
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editField, setEditField] = useState(null);
  const [editValue, setEditValue] = useState('');
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [passwordData, setPasswordData] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordError, setPasswordError] = useState('');
  const fileInputRef = useRef(null);

  const API_URL = 'http://localhost:5000/api';

  useEffect(() => {
    fetchProfile();
  }, [user.id]);

  const fetchProfile = async () => {
    try {
      const response = await fetch(`${API_URL}/profile/${user.id}`);
      const data = await response.json();
      if (data.success) {
        setProfile(data.profile);
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBlockedUsers = async () => {
    try {
      const response = await fetch(`${API_URL}/profile/${user.id}/blocked`);
      const data = await response.json();
      if (data.success) {
        setBlockedUsers(data.blockedUsers);
      }
    } catch (error) {
      console.error('Error fetching blocked users:', error);
    }
  };

  const updateProfile = async (updates) => {
    setSaving(true);
    try {
      const response = await fetch(`${API_URL}/profile/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await response.json();
      if (data.success) {
        setProfile(data.profile);
        setEditField(null);
        setEditValue('');
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size should be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const response = await fetch(`${API_URL}/profile/${user.id}/picture`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ profilePicture: reader.result })
        });
        const data = await response.json();
        if (data.success) {
          setProfile(prev => ({ ...prev, profilePicture: data.profilePicture }));
        }
      } catch (error) {
        console.error('Error uploading picture:', error);
      }
    };
    reader.readAsDataURL(file);
  };

  const removeProfilePicture = async () => {
    try {
      const response = await fetch(`${API_URL}/profile/${user.id}/picture`, {
        method: 'DELETE'
      });
      const data = await response.json();
      if (data.success) {
        setProfile(prev => ({ ...prev, profilePicture: '' }));
      }
    } catch (error) {
      console.error('Error removing picture:', error);
    }
  };

  const handleUnblock = async (targetUserId) => {
    try {
      const response = await fetch(`${API_URL}/profile/${user.id}/block`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUserId, action: 'unblock' })
      });
      const data = await response.json();
      if (data.success) {
        setBlockedUsers(prev => prev.filter(u => u.id !== targetUserId));
      }
    } catch (error) {
      console.error('Error unblocking user:', error);
    }
  };

  const handlePasswordChange = async () => {
    setPasswordError('');
    
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError('All fields are required');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 4) {
      setPasswordError('Password must be at least 4 characters');
      return;
    }

    try {
      const response = await fetch(`${API_URL}/profile/${user.id}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword
        })
      });
      const data = await response.json();
      if (data.success) {
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setActiveSection('main');
        alert('Password changed successfully');
      } else {
        setPasswordError(data.message);
      }
    } catch (error) {
      setPasswordError('Error changing password');
    }
  };

  const startEdit = (field, value) => {
    setEditField(field);
    setEditValue(value || '');
  };

  const saveEdit = () => {
    if (editField) {
      updateProfile({ [editField]: editValue });
    }
  };

  const cancelEdit = () => {
    setEditField(null);
    setEditValue('');
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toISOString().split('T')[0];
  };

  if (loading) {
    return (
      <div className="profile-container">
        <div className="profile-loading">
          <div className="loading-spinner"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  const renderMainSection = () => (
    <>
      {/* Profile Picture Section */}
      <div className="profile-picture-section">
        <div className="profile-avatar-large" onClick={() => fileInputRef.current?.click()}>
          {profile?.profilePicture ? (
            <img src={profile.profilePicture} alt="Profile" />
          ) : (
            <PersonIcon />
          )}
          <div className="avatar-overlay">
            <CameraIcon />
            <span>Change photo</span>
          </div>
        </div>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          hidden
        />
        {profile?.profilePicture && (
          <button className="remove-photo-btn" onClick={removeProfilePicture}>
            <DeleteIcon /> Remove photo
          </button>
        )}
      </div>

      {/* Username */}
      <div className="profile-section">
        <div className="section-label">Username</div>
        <div className="section-value">{profile?.username}</div>
        <div className="section-note">This is your unique username that others can use to find you.</div>
      </div>

      {/* Status Message */}
      <div className="profile-section editable" onClick={() => startEdit('statusMessage', profile?.statusMessage)}>
        <div className="section-label">About</div>
        <div className="section-content">
          <span className="section-value">{profile?.statusMessage || 'Add about info'}</span>
          <EditIcon />
        </div>
      </div>

      {/* Bio */}
      <div className="profile-section editable" onClick={() => startEdit('bio', profile?.bio)}>
        <div className="section-label">Bio</div>
        <div className="section-content">
          <span className="section-value">{profile?.bio || 'Add a bio'}</span>
          <EditIcon />
        </div>
      </div>

      {/* Email */}
      <div className="profile-section editable" onClick={() => startEdit('email', profile?.email)}>
        <div className="section-label">Email</div>
        <div className="section-content">
          <span className="section-value">{profile?.email || 'Add email'}</span>
          <EditIcon />
        </div>
      </div>

      {/* Phone */}
      <div className="profile-section editable" onClick={() => startEdit('phone', profile?.phone)}>
        <div className="section-label">Phone</div>
        <div className="section-content">
          <span className="section-value">{profile?.phone || 'Add phone number'}</span>
          <EditIcon />
        </div>
      </div>

      {/* Settings Menu Items */}
      <div className="profile-menu">
        <div className="menu-item" onClick={() => setActiveSection('notifications')}>
          <NotificationIcon />
          <span>Notifications</span>
        </div>
        <div className="menu-item" onClick={() => setActiveSection('privacy')}>
          <PrivacyIcon />
          <span>Privacy</span>
        </div>
        <div className="menu-item" onClick={() => { setActiveSection('blocked'); fetchBlockedUsers(); }}>
          <BlockIcon />
          <span>Blocked contacts</span>
        </div>
        <div className="menu-item" onClick={() => setActiveSection('theme')}>
          <ThemeIcon />
          <span>Theme</span>
        </div>
        <div className="menu-item" onClick={() => setActiveSection('password')}>
          <KeyIcon />
          <span>Change password</span>
        </div>
      </div>

      {/* Logout */}
      <div className="profile-menu danger">
        <div className="menu-item logout" onClick={onLogout}>
          <LogoutIcon />
          <span>Log out</span>
        </div>
      </div>
    </>
  );

  const renderNotificationsSection = () => (
    <div className="settings-section">
      <div className="settings-header">
        <button className="back-btn" onClick={() => setActiveSection('main')}>
          <BackIcon />
        </button>
        <h3>Notifications</h3>
      </div>

      <div className="settings-group">
        <div className="setting-item">
          <span>Message notifications</span>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={profile?.messageNotifications}
              onChange={(e) => updateProfile({ messageNotifications: e.target.checked })}
            />
            <span className="slider"></span>
          </label>
        </div>
        <div className="setting-item">
          <span>Call notifications</span>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={profile?.callNotifications}
              onChange={(e) => updateProfile({ callNotifications: e.target.checked })}
            />
            <span className="slider"></span>
          </label>
        </div>
        <div className="setting-item">
          <span>Sound</span>
          <label className="toggle-switch">
            <input
              type="checkbox"
              checked={profile?.soundEnabled}
              onChange={(e) => updateProfile({ soundEnabled: e.target.checked })}
            />
            <span className="slider"></span>
          </label>
        </div>
      </div>
    </div>
  );

  const renderPrivacySection = () => (
    <div className="settings-section">
      <div className="settings-header">
        <button className="back-btn" onClick={() => setActiveSection('main')}>
          <BackIcon />
        </button>
        <h3>Privacy</h3>
      </div>

      <div className="settings-group">
        <div className="setting-item select-setting">
          <span>Last seen</span>
          <select
            value={profile?.lastSeenVisibility}
            onChange={(e) => updateProfile({ lastSeenVisibility: e.target.value })}
          >
            <option value="everyone">Everyone</option>
            <option value="contacts">My contacts</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
        <div className="setting-item select-setting">
          <span>Profile photo</span>
          <select
            value={profile?.profilePhotoVisibility}
            onChange={(e) => updateProfile({ profilePhotoVisibility: e.target.value })}
          >
            <option value="everyone">Everyone</option>
            <option value="contacts">My contacts</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
        <div className="setting-item select-setting">
          <span>Status</span>
          <select
            value={profile?.statusVisibility}
            onChange={(e) => updateProfile({ statusVisibility: e.target.value })}
          >
            <option value="everyone">Everyone</option>
            <option value="contacts">My contacts</option>
            <option value="nobody">Nobody</option>
          </select>
        </div>
      </div>
    </div>
  );

  const renderBlockedSection = () => (
    <div className="settings-section">
      <div className="settings-header">
        <button className="back-btn" onClick={() => setActiveSection('main')}>
          <BackIcon />
        </button>
        <h3>Blocked contacts</h3>
      </div>

      <div className="blocked-list">
        {blockedUsers.length === 0 ? (
          <div className="empty-blocked">
            <BlockIcon />
            <p>No blocked contacts</p>
          </div>
        ) : (
          blockedUsers.map(blockedUser => (
            <div key={blockedUser.id} className="blocked-user">
              <div className="blocked-user-avatar">
                {blockedUser.profilePicture ? (
                  <img src={blockedUser.profilePicture} alt={blockedUser.username} />
                ) : (
                  <PersonIcon />
                )}
              </div>
              <span className="blocked-user-name">{blockedUser.username}</span>
              <button className="unblock-btn" onClick={() => handleUnblock(blockedUser.id)}>
                Unblock
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderThemeSection = () => (
    <div className="settings-section">
      <div className="settings-header">
        <button className="back-btn" onClick={() => setActiveSection('main')}>
          <BackIcon />
        </button>
        <h3>Theme</h3>
      </div>

      <div className="settings-group">
        <div className="theme-options">
          <label className={`theme-option ${profile?.theme === 'dark' ? 'active' : ''}`}>
            <input
              type="radio"
              name="theme"
              value="dark"
              checked={profile?.theme === 'dark'}
              onChange={(e) => updateProfile({ theme: e.target.value })}
            />
            <div className="theme-preview dark-theme">
              <span>Dark</span>
            </div>
          </label>
          <label className={`theme-option ${profile?.theme === 'light' ? 'active' : ''}`}>
            <input
              type="radio"
              name="theme"
              value="light"
              checked={profile?.theme === 'light'}
              onChange={(e) => updateProfile({ theme: e.target.value })}
            />
            <div className="theme-preview light-theme">
              <span>Light</span>
            </div>
          </label>
        </div>
      </div>
    </div>
  );

  const renderPasswordSection = () => (
    <div className="settings-section">
      <div className="settings-header">
        <button className="back-btn" onClick={() => setActiveSection('main')}>
          <BackIcon />
        </button>
        <h3>Change password</h3>
      </div>

      <div className="password-form">
        <div className="form-group">
          <label>Current password</label>
          <input
            type="password"
            value={passwordData.currentPassword}
            onChange={(e) => setPasswordData(prev => ({ ...prev, currentPassword: e.target.value }))}
            placeholder="Enter current password"
          />
        </div>
        <div className="form-group">
          <label>New password</label>
          <input
            type="password"
            value={passwordData.newPassword}
            onChange={(e) => setPasswordData(prev => ({ ...prev, newPassword: e.target.value }))}
            placeholder="Enter new password"
          />
        </div>
        <div className="form-group">
          <label>Confirm new password</label>
          <input
            type="password"
            value={passwordData.confirmPassword}
            onChange={(e) => setPasswordData(prev => ({ ...prev, confirmPassword: e.target.value }))}
            placeholder="Confirm new password"
          />
        </div>
        {passwordError && <div className="error-message">{passwordError}</div>}
        <button className="save-password-btn" onClick={handlePasswordChange}>
          Change password
        </button>
      </div>
    </div>
  );

  return (
    <div className="profile-container">
      {/* Header */}
      <div className="profile-header">
        <button className="back-btn" onClick={onBack}>
          <BackIcon />
        </button>
        <h2>Profile</h2>
      </div>

      <div className="profile-content">
        {activeSection === 'main' && renderMainSection()}
        {activeSection === 'notifications' && renderNotificationsSection()}
        {activeSection === 'privacy' && renderPrivacySection()}
        {activeSection === 'blocked' && renderBlockedSection()}
        {activeSection === 'theme' && renderThemeSection()}
        {activeSection === 'password' && renderPasswordSection()}
      </div>

      {/* Edit Modal */}
      {editField && (
        <div className="edit-modal-overlay" onClick={cancelEdit}>
          <div className="edit-modal" onClick={(e) => e.stopPropagation()}>
            <div className="edit-modal-header">
              <span>Edit {editField.replace(/([A-Z])/g, ' $1').toLowerCase()}</span>
              <button onClick={cancelEdit}><CloseIcon /></button>
            </div>
            <div className="edit-modal-body">
              {editField === 'bio' ? (
                <textarea
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  placeholder={`Enter your ${editField}`}
                  maxLength={500}
                  rows={4}
                  autoFocus
                />
              ) : (
                <input
                  type={editField === 'email' ? 'email' : editField === 'dateOfBirth' ? 'date' : 'text'}
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  placeholder={`Enter your ${editField}`}
                  autoFocus
                />
              )}
              {editField === 'bio' && (
                <div className="char-count">{editValue.length}/500</div>
              )}
            </div>
            <div className="edit-modal-footer">
              <button className="cancel-btn" onClick={cancelEdit}>Cancel</button>
              <button className="save-btn" onClick={saveEdit} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
