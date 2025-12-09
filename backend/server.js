const app = require('./src/app');
require('dotenv').config();
const connectDB = require('./src/config/db');
const Message = require('./src/models/message.model');
const User = require('./src/models/user.model');

const { createServer } = require("http");
const { Server } = require("socket.io");
const httpServer = createServer(app);
const io = new Server(httpServer, { 
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true
  },
  maxHttpBufferSize: 50 * 1024 * 1024 // 50MB for file transfers
});

// Connect to MongoDB
connectDB();

// Track online users: Map<username, { id, username, socketId }>
const onlineUsers = new Map();

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // User joins with their info
  socket.on("user-join", async (user) => {
    console.log(`User joined: ${user.username}`);
    
    // Update user online status in DB
    await User.findOneAndUpdate(
      { username: user.username },
      { isOnline: true, lastSeen: new Date() }
    );
    
    // Store user info with socket id
    onlineUsers.set(user.username, {
      id: user.id,
      username: user.username,
      socketId: socket.id
    });

    // Broadcast updated online users list to all clients
    io.emit("online-users", Array.from(onlineUsers.values()));
    
    // Notify others that user joined
    socket.broadcast.emit("user-joined", { username: user.username });

    // Send any undelivered messages status
    await Message.updateMany(
      { receiver: user.username, status: 'sent' },
      { status: 'delivered' }
    );
  });

  socket.on("disconnect", async () => {
    // Find and remove disconnected user
    let disconnectedUser = null;
    onlineUsers.forEach((user, username) => {
      if (user.socketId === socket.id) {
        disconnectedUser = username;
      }
    });

    if (disconnectedUser) {
      // Update user offline status in DB
      await User.findOneAndUpdate(
        { username: disconnectedUser },
        { isOnline: false, lastSeen: new Date() }
      );

      onlineUsers.delete(disconnectedUser);
      console.log(`User disconnected: ${disconnectedUser}`);
      
      // Broadcast updated online users list
      io.emit("online-users", Array.from(onlineUsers.values()));
      
      // Notify others that user left with last seen
      socket.broadcast.emit("user-left", { 
        username: disconnectedUser,
        lastSeen: new Date()
      });
    }
  });

  // Private message between two users
  socket.on("private-message", async (data) => {
    const { to, from, message } = data;
    console.log(`Message from ${from} to ${to}: ${message}`);

    const targetUser = onlineUsers.get(to);
    const messageStatus = targetUser ? 'delivered' : 'sent';
    const now = new Date();

    // Save message to database
    const savedMessage = await Message.create({
      sender: from,
      receiver: to,
      message: message,
      timestamp: now,
      status: messageStatus
    });

    if (targetUser) {
      // Send to specific user
      io.to(targetUser.socketId).emit("private-message", {
        _id: savedMessage._id,
        from,
        message,
        timestamp: now.toLocaleTimeString(),
        status: messageStatus
      });

      // Send delivery confirmation back to sender
      socket.emit("message-delivered", {
        messageId: savedMessage._id,
        status: 'delivered'
      });
    }

    // Send message ID back to sender
    socket.emit("message-sent", {
      tempId: data.tempId,
      messageId: savedMessage._id,
      status: messageStatus
    });
  });

  // Mark messages as read
  socket.on("messages-read", async (data) => {
    const { from, to } = data;
    
    // Update all messages from this sender as read
    await Message.updateMany(
      { sender: from, receiver: to, status: { $ne: 'read' } },
      { status: 'read' }
    );

    // Notify sender that messages were read
    const senderSocket = onlineUsers.get(from);
    if (senderSocket) {
      io.to(senderSocket.socketId).emit("messages-read-receipt", {
        by: to,
        from: from
      });
    }
  });

  // Delete message for everyone
  socket.on("delete-for-everyone", async (data) => {
    const { messageId, from, to } = data;
    
    await Message.findByIdAndUpdate(messageId, {
      deletedForEveryone: true,
      message: 'This message was deleted'
    });

    // Notify the other user
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("message-deleted", {
        messageId,
        deletedForEveryone: true
      });
    }
  });

  // Typing indicator for private chat
  socket.on("typing", (data) => {
    const { to, from, isTyping } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("user-typing", { from, isTyping });
    }
  });

  // Live typing preview - send text as user types
  socket.on("live-typing-preview", (data) => {
    const { to, from, text } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("live-typing-preview", { from, text });
    }
  });

  // Clear preview when message is sent or cleared
  socket.on("clear-preview", (data) => {
    const { to, from } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("clear-preview", { from });
    }
  });

  // Get user status (online/last seen)
  socket.on("get-user-status", async (username) => {
    const user = await User.findOne({ username }).select('isOnline lastSeen');
    socket.emit("user-status", {
      username,
      isOnline: onlineUsers.has(username),
      lastSeen: user?.lastSeen
    });
  });

  // ============== FILE/IMAGE SHARING (Direct - No DB Storage) ==============
  socket.on("send-file", (data) => {
    const { to, from, file, fileName, fileType, fileSize } = data;
    console.log(`File from ${from} to ${to}: ${fileName} (${fileSize} bytes)`);
    
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("receive-file", {
        from,
        file,
        fileName,
        fileType,
        fileSize,
        timestamp: new Date().toLocaleTimeString()
      });
      socket.emit("file-sent", { success: true, fileName });
    } else {
      socket.emit("file-sent", { success: false, error: "User is offline" });
    }
  });

  // ============== WEBRTC VIDEO/AUDIO CALL SIGNALING ==============
  // Initiate a call
  socket.on("call-user", (data) => {
    const { to, from, offer, callType } = data;
    console.log(`${callType} call from ${from} to ${to}`);
    
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("incoming-call", {
        from,
        offer,
        callType
      });
    } else {
      socket.emit("call-failed", { error: "User is offline" });
    }
  });

  // Answer a call
  socket.on("call-answer", (data) => {
    const { to, from, answer } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("call-answered", {
        from,
        answer
      });
    }
  });

  // ICE candidate exchange
  socket.on("ice-candidate", (data) => {
    const { to, candidate } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("ice-candidate", {
        candidate
      });
    }
  });

  // End call
  socket.on("end-call", (data) => {
    const { to } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("call-ended");
    }
  });

  // Reject call
  socket.on("reject-call", (data) => {
    const { to, from } = data;
    const targetUser = onlineUsers.get(to);
    if (targetUser) {
      io.to(targetUser.socketId).emit("call-rejected", { from });
    }
  });
});

httpServer.listen(3000, () => {
  console.log('Server is running on port 3000');
});