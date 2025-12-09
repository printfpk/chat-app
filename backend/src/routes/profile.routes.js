const express = require('express');
const router = express.Router();
const User = require('../models/user.model');

// Get user profile
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await User.findById(userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      profile: {
        id: user._id,
        username: user.username,
        bio: user.bio,
        statusMessage: user.statusMessage,
        profilePicture: user.profilePicture,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        theme: user.theme,
        chatBackground: user.chatBackground,
        messageNotifications: user.messageNotifications,
        callNotifications: user.callNotifications,
        soundEnabled: user.soundEnabled,
        lastSeenVisibility: user.lastSeenVisibility,
        profilePhotoVisibility: user.profilePhotoVisibility,
        statusVisibility: user.statusVisibility,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update user profile
router.put('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;

    // Fields that can be updated
    const allowedUpdates = [
      'bio', 'statusMessage', 'profilePicture', 'email', 'phone',
      'dateOfBirth', 'gender', 'theme', 'chatBackground',
      'messageNotifications', 'callNotifications', 'soundEnabled',
      'lastSeenVisibility', 'profilePhotoVisibility', 'statusVisibility'
    ];

    // Filter out any fields that aren't allowed to be updated
    const filteredUpdates = {};
    Object.keys(updates).forEach(key => {
      if (allowedUpdates.includes(key)) {
        filteredUpdates[key] = updates[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: filteredUpdates },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      profile: {
        id: user._id,
        username: user.username,
        bio: user.bio,
        statusMessage: user.statusMessage,
        profilePicture: user.profilePicture,
        email: user.email,
        phone: user.phone,
        dateOfBirth: user.dateOfBirth,
        gender: user.gender,
        theme: user.theme,
        chatBackground: user.chatBackground,
        messageNotifications: user.messageNotifications,
        callNotifications: user.callNotifications,
        soundEnabled: user.soundEnabled,
        lastSeenVisibility: user.lastSeenVisibility,
        profilePhotoVisibility: user.profilePhotoVisibility,
        statusVisibility: user.statusVisibility
      }
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Update profile picture
router.put('/:userId/picture', async (req, res) => {
  try {
    const { userId } = req.params;
    const { profilePicture } = req.body;

    if (!profilePicture) {
      return res.status(400).json({ success: false, message: 'Profile picture is required' });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { profilePicture } },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      message: 'Profile picture updated successfully',
      profilePicture: user.profilePicture
    });
  } catch (error) {
    console.error('Error updating profile picture:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Remove profile picture
router.delete('/:userId/picture', async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: { profilePicture: '' } },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      message: 'Profile picture removed successfully'
    });
  } catch (error) {
    console.error('Error removing profile picture:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Block/Unblock user
router.post('/:userId/block', async (req, res) => {
  try {
    const { userId } = req.params;
    const { targetUserId, action } = req.body;

    if (!targetUserId || !action) {
      return res.status(400).json({ success: false, message: 'Target user ID and action are required' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (action === 'block') {
      if (!user.blockedUsers.includes(targetUserId)) {
        user.blockedUsers.push(targetUserId);
      }
    } else if (action === 'unblock') {
      user.blockedUsers = user.blockedUsers.filter(id => id.toString() !== targetUserId);
    }

    await user.save();

    res.json({
      success: true,
      message: action === 'block' ? 'User blocked successfully' : 'User unblocked successfully',
      blockedUsers: user.blockedUsers
    });
  } catch (error) {
    console.error('Error blocking/unblocking user:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Get blocked users
router.get('/:userId/blocked', async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId).populate('blockedUsers', 'username profilePicture');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    res.json({
      success: true,
      blockedUsers: user.blockedUsers.map(u => ({
        id: u._id,
        username: u.username,
        profilePicture: u.profilePicture
      }))
    });
  } catch (error) {
    console.error('Error fetching blocked users:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Change password
router.put('/:userId/password', async (req, res) => {
  try {
    const { userId } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required' });
    }

    if (newPassword.length < 4) {
      return res.status(400).json({ success: false, message: 'New password must be at least 4 characters' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Error changing password:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
