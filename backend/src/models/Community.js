const mongoose = require('mongoose');

const communitySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Community name is required'],
    trim: true,
    maxlength: [100, 'Community name cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Community description is required'],
    trim: true,
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  type: {
    type: String,
    enum: ['neighborhood', 'city', 'district', 'state', 'topic_based'],
    required: [true, 'Community type is required']
  },
  category: {
    type: String,
    enum: ['general', 'roads', 'waste_management', 'water_supply', 'electricity', 'safety', 'environment', 'transport', 'healthcare', 'education'],
    default: 'general'
  },
  location: {
    type: {
      type: String,
      enum: ['Point', 'Polygon'],
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      validate: {
        validator: function(coords) {
          if (this.location.type === 'Point') {
            return coords.length === 2 && 
                   coords[0] >= -180 && coords[0] <= 180 && 
                   coords[1] >= -90 && coords[1] <= 90;
          }
          return coords.length >= 6; // Minimum for polygon
        },
        message: 'Invalid coordinates format'
      }
    },
    address: String,
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    pincode: {
      type: String,
      match: [/^[1-9][0-9]{5}$/, 'Please enter a valid pincode']
    },
    radius: {
      type: Number,
      default: 5000, // 5km default radius
      min: 100,
      max: 50000
    }
  },
  createdBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: [true, 'Community creator is required']
  },
  moderators: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    assignedAt: {
      type: Date,
      default: Date.now
    },
    permissions: {
      canDeletePosts: { type: Boolean, default: true },
      canBanUsers: { type: Boolean, default: false },
      canEditCommunity: { type: Boolean, default: false }
    }
  }],
  members: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    role: {
      type: String,
      enum: ['member', 'active_member', 'contributor'],
      default: 'member'
    },
    reputation: {
      type: Number,
      default: 0
    }
  }],
  posts: [{
    author: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true
    },
    title: {
      type: String,
      required: true,
      maxlength: [200, 'Post title cannot exceed 200 characters']
    },
    content: {
      type: String,
      required: true,
      maxlength: [2000, 'Post content cannot exceed 2000 characters']
    },
    images: [{
      url: String,
      publicId: String,
      caption: String
    }],
    tags: [String],
    relatedReports: [{
      type: mongoose.Schema.ObjectId,
      ref: 'Report'
    }],
    votes: [{
      user: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
      },
      voteType: {
        type: String,
        enum: ['upvote', 'downvote']
      },
      createdAt: {
        type: Date,
        default: Date.now
      }
    }],
    voteCount: {
      type: Number,
      default: 0
    },
    comments: [{
      author: {
        type: mongoose.Schema.ObjectId,
        ref: 'User'
      },
      text: {
        type: String,
        required: true,
        maxlength: [500, 'Comment cannot exceed 500 characters']
      },
      createdAt: {
        type: Date,
        default: Date.now
      },
      isModerated: {
        type: Boolean,
        default: false
      }
    }],
    isPinned: {
      type: Boolean,
      default: false
    },
    isModerated: {
      type: Boolean,
      default: false
    },
    moderationReason: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  rules: [{
    title: {
      type: String,
      required: true
    },
    description: {
      type: String,
      required: true
    },
    order: {
      type: Number,
      default: 0
    }
  }],
  settings: {
    isPrivate: {
      type: Boolean,
      default: false
    },
    requireApproval: {
      type: Boolean,
      default: false
    },
    allowImages: {
      type: Boolean,
      default: true
    },
    allowReportLinks: {
      type: Boolean,
      default: true
    },
    autoModeration: {
      type: Boolean,
      default: true
    },
    maxPostsPerDay: {
      type: Number,
      default: 10
    }
  },
  stats: {
    totalMembers: {
      type: Number,
      default: 0
    },
    totalPosts: {
      type: Number,
      default: 0
    },
    totalComments: {
      type: Number,
      default: 0
    },
    activeMembers: {
      type: Number,
      default: 0
    },
    lastActivity: {
      type: Date,
      default: Date.now
    }
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verifiedAt: Date,
  verifiedBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
communitySchema.index({ location: '2dsphere' });
communitySchema.index({ type: 1, category: 1 });
communitySchema.index({ 'location.city': 1, 'location.state': 1 });
communitySchema.index({ createdBy: 1 });
communitySchema.index({ 'members.user': 1 });
communitySchema.index({ isActive: 1, isVerified: 1 });

// Virtual for member count
communitySchema.virtual('memberCount').get(function() {
  return this.members.length;
});

// Virtual for post count
communitySchema.virtual('postCount').get(function() {
  return this.posts.length;
});

// Pre-save middleware to update stats
communitySchema.pre('save', function(next) {
  if (this.isModified('members')) {
    this.stats.totalMembers = this.members.length;
    this.stats.activeMembers = this.members.filter(member => 
      member.reputation > 0 || 
      (Date.now() - member.joinedAt) < 30 * 24 * 60 * 60 * 1000 // Active in last 30 days
    ).length;
  }
  
  if (this.isModified('posts')) {
    this.stats.totalPosts = this.posts.length;
    this.stats.totalComments = this.posts.reduce((total, post) => total + post.comments.length, 0);
    this.stats.lastActivity = new Date();
  }
  
  next();
});

// Method to add member
communitySchema.methods.addMember = function(userId) {
  // Check if user is already a member
  const existingMember = this.members.find(member => member.user.equals(userId));
  if (existingMember) {
    throw new Error('User is already a member of this community');
  }
  
  this.members.push({
    user: userId,
    joinedAt: new Date(),
    role: 'member',
    reputation: 0
  });
  
  return this.save();
};

// Method to remove member
communitySchema.methods.removeMember = function(userId) {
  this.members = this.members.filter(member => !member.user.equals(userId));
  return this.save();
};

// Method to add moderator
communitySchema.methods.addModerator = function(userId, permissions = {}) {
  // Remove from regular members if exists
  this.members = this.members.filter(member => !member.user.equals(userId));
  
  // Add as moderator
  this.moderators.push({
    user: userId,
    assignedAt: new Date(),
    permissions: {
      canDeletePosts: permissions.canDeletePosts || true,
      canBanUsers: permissions.canBanUsers || false,
      canEditCommunity: permissions.canEditCommunity || false
    }
  });
  
  return this.save();
};

// Method to create post
communitySchema.methods.createPost = function(postData) {
  const post = {
    author: postData.author,
    title: postData.title,
    content: postData.content,
    images: postData.images || [],
    tags: postData.tags || [],
    relatedReports: postData.relatedReports || [],
    votes: [],
    voteCount: 0,
    comments: [],
    isPinned: false,
    isModerated: false,
    createdAt: new Date()
  };
  
  this.posts.push(post);
  return this.save();
};

// Method to add vote to post
communitySchema.methods.voteOnPost = function(postId, userId, voteType) {
  const post = this.posts.id(postId);
  if (!post) {
    throw new Error('Post not found');
  }
  
  // Remove existing vote from this user
  post.votes = post.votes.filter(vote => !vote.user.equals(userId));
  
  // Add new vote if not removing
  if (voteType !== 'remove') {
    post.votes.push({
      user: userId,
      voteType: voteType,
      createdAt: new Date()
    });
  }
  
  // Recalculate vote count
  post.voteCount = post.votes.reduce((count, vote) => {
    return count + (vote.voteType === 'upvote' ? 1 : -1);
  }, 0);
  
  return this.save();
};

// Method to add comment to post
communitySchema.methods.addComment = function(postId, userId, text) {
  const post = this.posts.id(postId);
  if (!post) {
    throw new Error('Post not found');
  }
  
  post.comments.push({
    author: userId,
    text: text,
    createdAt: new Date(),
    isModerated: false
  });
  
  return this.save();
};

// Static method to find communities by location
communitySchema.statics.findByLocation = function(longitude, latitude, maxDistance = 10000) {
  return this.find({
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [longitude, latitude]
        },
        $maxDistance: maxDistance
      }
    },
    isActive: true
  });
};

// Static method to find communities by city/state
communitySchema.statics.findByCityState = function(city, state) {
  return this.find({
    'location.city': new RegExp(city, 'i'),
    'location.state': new RegExp(state, 'i'),
    isActive: true
  }).sort({ 'stats.totalMembers': -1 });
};

// Static method to get trending communities
communitySchema.statics.getTrending = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ 
      'stats.activeMembers': -1, 
      'stats.totalPosts': -1, 
      'stats.lastActivity': -1 
    })
    .limit(limit)
    .populate('createdBy', 'fullName avatar');
};

// Static method to search communities
communitySchema.statics.searchCommunities = function(query, filters = {}) {
  const searchQuery = {
    $or: [
      { name: new RegExp(query, 'i') },
      { description: new RegExp(query, 'i') },
      { category: new RegExp(query, 'i') }
    ],
    isActive: true,
    ...filters
  };
  
  return this.find(searchQuery)
    .sort({ 'stats.totalMembers': -1 })
    .limit(50);
};

module.exports = mongoose.model('Community', communitySchema);
