const express = require('express');
const router = express.Router();
const Message = require('../models/message.model');

// Get chat history between two users
router.get('/history/:user1/:user2', async (req, res) => {
  try {
    const { user1, user2 } = req.params;
    const { page = 1, limit = 50 } = req.query;

    const messages = await Message.find({
      $or: [
        { sender: user1, receiver: user2 },
        { sender: user2, receiver: user1 }
      ],
      deletedForEveryone: false,
      deletedFor: { $ne: user1 }
    })
    .sort({ timestamp: -1 })
    .skip((page - 1) * limit)
    .limit(parseInt(limit));

    res.json({
      success: true,
      messages: messages.reverse()
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Search messages
router.get('/search', async (req, res) => {
  try {
    const { query, user1, user2 } = req.query;

    const messages = await Message.find({
      $or: [
        { sender: user1, receiver: user2 },
        { sender: user2, receiver: user1 }
      ],
      message: { $regex: query, $options: 'i' },
      deletedForEveryone: false,
      deletedFor: { $ne: user1 }
    })
    .sort({ timestamp: -1 })
    .limit(50);

    res.json({
      success: true,
      messages: messages.reverse()
    });
  } catch (error) {
    console.error('Error searching messages:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete message for me
router.patch('/delete-for-me/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { username } = req.body;

    await Message.findByIdAndUpdate(messageId, {
      $addToSet: { deletedFor: username }
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Delete message for everyone
router.patch('/delete-for-everyone/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { username } = req.body;

    const message = await Message.findById(messageId);
    
    // Only sender can delete for everyone
    if (message.sender !== username) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Message.findByIdAndUpdate(messageId, {
      deletedForEveryone: true,
      message: 'This message was deleted'
    });

    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
