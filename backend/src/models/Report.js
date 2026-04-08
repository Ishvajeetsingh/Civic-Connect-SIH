const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Report title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Report description is required'],
    trim: true,
    maxlength: [2000, 'Description cannot exceed 2000 characters']
  },
  category: {
    type: String,
    required: [true, 'Category is required'],
    enum: [
      'pothole', 'streetlight', 'garbage', 'water_supply', 'drainage', 
      'traffic', 'noise_pollution', 'air_pollution', 'public_transport', 
      'road_maintenance', 'park_maintenance', 'other'
    ]
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
      default: 'Point'
    },
    coordinates: {
      type: [Number],
      required: [true, 'Location coordinates are required'],
      validate: {
        validator: function(coords) {
          return coords.length === 2 && 
                 coords[0] >= -180 && coords[0] <= 180 && // longitude
                 coords[1] >= -90 && coords[1] <= 90;     // latitude
        },
        message: 'Invalid coordinates format'
      }
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true
    },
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
    }
  },
  images: [{
    url: {
      type: String,
      required: true
    },
    publicId: String,
    caption: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  reportedBy: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  status: {
    type: String,
    enum: ['submitted', 'under_review', 'in_progress', 'resolved', 'rejected', 'duplicate'],
    default: 'submitted'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium'
  },
  assignedTo: {
    officer: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    department: {
      type: String,
      trim: true
    },
    assignedAt: Date
  },
  timeline: [{
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'in_progress', 'resolved', 'rejected', 'duplicate']
    },
    description: String,
    updatedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  }],
  comments: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      required: true,
      maxlength: [500, 'Comment cannot exceed 500 characters']
    },
    isOfficial: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  votes: [{
    user: {
      type: mongoose.Schema.ObjectId,
      ref: 'User',
      required: true
    },
    voteType: {
      type: String,
      enum: ['upvote', 'downvote'],
      required: true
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
  viewCount: {
    type: Number,
    default: 0
  },
  aiAnalysis: {
    summary: String,
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical']
    },
    suggestedDepartment: String,
    estimatedResolutionTime: String,
    recommendations: [String],
    confidence: {
      type: Number,
      min: 0,
      max: 1
    },
    generatedAt: Date,
    model: String
  },
  resolution: {
    resolutionNotes: String,
    resolutionImages: [{
      url: String,
      publicId: String,
      caption: String
    }],
    resolvedAt: Date,
    resolvedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    }
  },
  metadata: {
    deviceInfo: {
      platform: String,
      version: String,
      model: String
    },
    reportMethod: {
      type: String,
      enum: ['mobile_app', 'web_app', 'api'],
      default: 'mobile_app'
    },
    ipAddress: String,
    userAgent: String
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isDuplicate: {
    type: Boolean,
    default: false
  },
  duplicateOf: {
    type: mongoose.Schema.ObjectId,
    ref: 'Report'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance and geospatial queries
reportSchema.index({ location: '2dsphere' });
reportSchema.index({ category: 1, status: 1 });
reportSchema.index({ reportedBy: 1, createdAt: -1 });
reportSchema.index({ 'location.city': 1, 'location.state': 1 });
reportSchema.index({ status: 1, priority: 1 });
reportSchema.index({ createdAt: -1 });
reportSchema.index({ voteCount: -1 });

// Virtual for days since reported
reportSchema.virtual('daysSinceReported').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Virtual for current status duration
reportSchema.virtual('statusDuration').get(function() {
  const lastUpdate = this.timeline.length > 0 ? 
    this.timeline[this.timeline.length - 1].updatedAt : 
    this.createdAt;
  return Math.floor((Date.now() - lastUpdate) / (1000 * 60 * 60 * 24));
});

// Pre-save middleware to add initial timeline entry
reportSchema.pre('save', function(next) {
  if (this.isNew) {
    this.timeline.push({
      status: this.status,
      description: 'Report submitted',
      updatedBy: this.reportedBy,
      updatedAt: new Date()
    });
  }
  next();
});

// Method to update report status
reportSchema.methods.updateStatus = function(newStatus, updatedBy, description) {
  this.status = newStatus;
  this.timeline.push({
    status: newStatus,
    description: description || `Status changed to ${newStatus}`,
    updatedBy: updatedBy,
    updatedAt: new Date()
  });
  
  if (newStatus === 'resolved') {
    this.resolution.resolvedAt = new Date();
    this.resolution.resolvedBy = updatedBy;
  }
  
  return this.save();
};

// Method to add comment
reportSchema.methods.addComment = function(userId, text, isOfficial = false) {
  this.comments.push({
    user: userId,
    text: text,
    isOfficial: isOfficial,
    createdAt: new Date()
  });
  return this.save();
};

// Method to add vote
reportSchema.methods.addVote = function(userId, voteType) {
  // Remove existing vote from this user
  this.votes = this.votes.filter(vote => !vote.user.equals(userId));
  
  // Add new vote if not removing
  if (voteType !== 'remove') {
    this.votes.push({
      user: userId,
      voteType: voteType,
      createdAt: new Date()
    });
  }
  
  // Recalculate vote count
  this.voteCount = this.votes.reduce((count, vote) => {
    return count + (vote.voteType === 'upvote' ? 1 : -1);
  }, 0);
  
  return this.save();
};

// Method to increment view count
reportSchema.methods.incrementViews = function() {
  this.viewCount += 1;
  return this.save();
};

// Static method to find nearby reports
reportSchema.statics.findNearby = function(longitude, latitude, maxDistance = 5000) {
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

// Static method to get reports by category and location
reportSchema.statics.findByCategoryAndLocation = function(category, city, state) {
  const query = {
    category: category,
    isActive: true
  };
  
  if (city) query['location.city'] = new RegExp(city, 'i');
  if (state) query['location.state'] = new RegExp(state, 'i');
  
  return this.find(query).sort({ createdAt: -1 });
};

// Static method to get trending reports
reportSchema.statics.getTrending = function(limit = 10) {
  return this.find({ isActive: true })
    .sort({ voteCount: -1, viewCount: -1, createdAt: -1 })
    .limit(limit)
    .populate('reportedBy', 'fullName avatar');
};

// Static method to get reports statistics
reportSchema.statics.getStats = function(filters = {}) {
  const matchQuery = { isActive: true, ...filters };
  
  return this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalReports: { $sum: 1 },
        resolvedReports: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
        },
        inProgressReports: {
          $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] }
        },
        pendingReports: {
          $sum: { $cond: [{ $in: ['$status', ['submitted', 'under_review']] }, 1, 0] }
        },
        averageVotes: { $avg: '$voteCount' },
        totalViews: { $sum: '$viewCount' }
      }
    }
  ]);
};

module.exports = mongoose.model('Report', reportSchema);
