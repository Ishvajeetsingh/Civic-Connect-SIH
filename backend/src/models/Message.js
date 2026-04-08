const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: String,
    required: [true, 'Conversation ID is required'],
    index: true
  },
  sender: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Sender is required']
  },
  content: {
    text: {
      type: String,
      required: [true, 'Message content is required'],
      maxlength: [2000, 'Message cannot exceed 2000 characters']
    },
    type: {
      type: String,
      enum: ['text', 'image', 'audio', 'file', 'ai_response', 'system'],
      default: 'text'
    },
    metadata: {
      language: {
        type: String,
        enum: ['en', 'hi', 'bn', 'te', 'mr', 'ta', 'gu', 'kn', 'ml', 'or'],
        default: 'en'
      },
      originalText: String, // For voice-to-text conversion
      confidence: Number,   // For AI confidence scores
      attachments: [{
        type: {
          type: String,
          enum: ['image', 'audio', 'document']
        },
        url: String,
        filename: String,
        size: Number,
        mimeType: String
      }]
    }
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      validate: {
        validator: function(coords) {
          return !coords || (coords.length === 2 && 
                 coords[0] >= -180 && coords[0] <= 180 && 
                 coords[1] >= -90 && coords[1] <= 90);
        },
        message: 'Invalid coordinates format'
      }
    },
    address: String,
    city: String,
    state: String
  },
  aiContext: {
    isAiGenerated: {
      type: Boolean,
      default: false
    },
    model: {
      type: String,
      enum: ['gemini-pro', 'gemini-vision', 'custom'],
      default: 'gemini-pro'
    },
    prompt: String,
    processingTime: Number, // in milliseconds
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    tokens: {
      input: Number,
      output: Number,
      total: Number
    },
    contextUsed: {
      conversationHistory: Boolean,
      userProfile: Boolean,
      locationData: Boolean,
      reportData: Boolean
    }
  },
  reactions: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    emoji: {
      type: String,
      enum: ['👍', '👎', '❤️', '😊', '😢', '😡', '🤔']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  reactionCounts: {
    '👍': { type: Number, default: 0 },
    '👎': { type: Number, default: 0 },
    '❤️': { type: Number, default: 0 },
    '😊': { type: Number, default: 0 },
    '😢': { type: Number, default: 0 },
    '😡': { type: Number, default: 0 },
    '🤔': { type: Number, default: 0 }
  },
  readBy: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    readAt: {
      type: Date,
      default: Date.now
    }
  }],
  editHistory: [{
    originalText: String,
    editedAt: {
      type: Date,
      default: Date.now
    },
    reason: String
  }],
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: Date,
  isEdited: {
    type: Boolean,
    default: false
  },
  parentMessage: {
    type: mongoose.Schema.ObjectId,
    ref: 'Message'
  },
  threadMessages: [{
    type: mongoose.Schema.ObjectId,
    ref: 'Message'
  }],
  priority: {
    type: String,
    enum: ['low', 'normal', 'high', 'urgent'],
    default: 'normal'
  },
  tags: [String],
  attachments: [{
    url: String,
    publicId: String,
    filename: String,
    size: Number,
    mimeType: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ sender: 1, createdAt: -1 });
messageSchema.index({ 'aiContext.isAiGenerated': 1 });
messageSchema.index({ isDeleted: 1 });
messageSchema.index({ location: '2dsphere' });

// Virtual for message age
messageSchema.virtual('messageAge').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60)); // in minutes
});

// Virtual for thread count
messageSchema.virtual('threadCount').get(function() {
  return this.threadMessages.length;
});

// Pre-save middleware to update reaction counts
messageSchema.pre('save', function(next) {
  if (this.isModified('reactions')) {
    // Reset all counts
    this.reactionCounts = {
      '👍': 0, '👎': 0, '❤️': 0, '😊': 0, '😢': 0, '😡': 0, '🤔': 0
    };
    
    // Count reactions
    this.reactions.forEach(reaction => {
      if (this.reactionCounts.hasOwnProperty(reaction.emoji)) {
        this.reactionCounts[reaction.emoji]++;
      }
    });
  }
  next();
});

// Method to add reaction
messageSchema.methods.addReaction = function(userId, emoji) {
  // Remove existing reaction from this user
  this.reactions = this.reactions.filter(reaction => 
    !reaction.user.equals(userId)
  );
  
  // Add new reaction
  this.reactions.push({
    user: userId,
    emoji: emoji,
    createdAt: new Date()
  });
  
  return this.save();
};

// Method to remove reaction
messageSchema.methods.removeReaction = function(userId, emoji) {
  this.reactions = this.reactions.filter(reaction => 
    !(reaction.user.equals(userId) && reaction.emoji === emoji)
  );
  
  return this.save();
};

// Method to mark as read
messageSchema.methods.markAsRead = function(userId) {
  // Check if already read by this user
  const alreadyRead = this.readBy.some(read => read.user.equals(userId));
  
  if (!alreadyRead) {
    this.readBy.push({
      user: userId,
      readAt: new Date()
    });
    return this.save();
  }
  
  return Promise.resolve(this);
};

// Method to edit message
messageSchema.methods.editMessage = function(newText, reason = 'User edit') {
  // Store original text in edit history
  this.editHistory.push({
    originalText: this.content.text,
    editedAt: new Date(),
    reason: reason
  });
  
  // Update message content
  this.content.text = newText;
  this.isEdited = true;
  
  return this.save();
};

// Method to soft delete message
messageSchema.methods.softDelete = function() {
  this.isDeleted = true;
  this.deletedAt = new Date();
  return this.save();
};

// Static method to get conversation messages
messageSchema.statics.getConversationMessages = function(conversationId, page = 1, limit = 50) {
  const skip = (page - 1) * limit;
  
  return this.find({
    conversationId: conversationId,
    isDeleted: false
  })
  .populate('sender', 'fullName avatar')
  .sort({ createdAt: -1 })
  .skip(skip)
  .limit(limit);
};

// Static method to get AI messages
messageSchema.statics.getAIMessages = function(userId, limit = 20) {
  return this.find({
    sender: userId,
    'aiContext.isAiGenerated': true,
    isDeleted: false
  })
  .populate('sender', 'fullName avatar')
  .sort({ createdAt: -1 })
  .limit(limit);
};

// Static method to search messages
messageSchema.statics.searchMessages = function(query, filters = {}) {
  const searchQuery = {
    'content.text': new RegExp(query, 'i'),
    isDeleted: false,
    ...filters
  };
  
  return this.find(searchQuery)
    .populate('sender', 'fullName avatar')
    .sort({ createdAt: -1 })
    .limit(100);
};

// Static method to get message statistics
messageSchema.statics.getMessageStats = function(userId) {
  return this.aggregate([
    {
      $match: {
        sender: mongoose.Types.ObjectId(userId),
        isDeleted: false
      }
    },
    {
      $group: {
        _id: null,
        totalMessages: { $sum: 1 },
        aiMessages: {
          $sum: { $cond: ['$aiContext.isAiGenerated', 1, 0] }
        },
        userMessages: {
          $sum: { $cond: ['$aiContext.isAiGenerated', 0, 1] }
        },
        totalReactions: { $sum: { $size: '$reactions' } },
        conversationsCount: { $addToSet: '$conversationId' }
      }
    },
    {
      $project: {
        totalMessages: 1,
        aiMessages: 1,
        userMessages: 1,
        totalReactions: 1,
        conversationsCount: { $size: '$conversationsCount' }
      }
    }
  ]);
};

// Static method to get recent conversations
messageSchema.statics.getRecentConversations = function(userId, limit = 10) {
  return this.aggregate([
    {
      $match: {
        sender: userId,
        isDeleted: false
      }
    },
    {
      $sort: { createdAt: -1 }
    },
    {
      $group: {
        _id: '$conversationId',
        lastMessage: { $first: '$$ROOT' },
        messageCount: { $sum: 1 },
        unreadCount: {
          $sum: {
            $cond: [
              { $in: [userId, '$readBy.user'] },
              0,
              1
            ]
          }
        }
      }
    },
    {
      $sort: { 'lastMessage.createdAt': -1 }
    },
    {
      $limit: limit
    }
  ]);
};

module.exports = mongoose.model('Message', messageSchema);
