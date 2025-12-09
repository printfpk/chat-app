const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: [true, 'Username is required'],
    unique: true,
    trim: true,
    minlength: [3, 'Username must be at least 3 characters']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [4, 'Password must be at least 4 characters']
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  avatar: {
    type: String,
    default: ''
  },
  bio: {
    type: String,
    maxlength: [150, 'Bio cannot exceed 150 characters'],
    default: 'Hey there! I am using ChatApp'
  },
  status: {
    type: String,
    enum: ['available', 'busy', 'away', 'dnd'],
    default: 'available'
  },
  statusMessage: {
    type: String,
    maxlength: [100, 'Status message cannot exceed 100 characters'],
    default: ''
  },
  theme: {
    type: String,
    enum: ['dark', 'light', 'system'],
    default: 'dark'
  },
  notifications: {
    sound: { type: Boolean, default: true },
    desktop: { type: Boolean, default: true },
    messagePreview: { type: Boolean, default: true }
  },
  privacy: {
    showLastSeen: { type: Boolean, default: true },
    showOnlineStatus: { type: Boolean, default: true },
    showReadReceipts: { type: Boolean, default: true },
    showProfilePhoto: { type: String, enum: ['everyone', 'contacts', 'nobody'], default: 'everyone' }
  },
  blockedUsers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  lastSeen: {
    type: Date,
    default: Date.now
  },
  isOnline: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function() {
  if (!this.isModified('password')) {
    return;
  }
  
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
