const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Report = require('../models/Report');
const User = require('../models/User');
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { sendReportStatusEmail } = require('../utils/sendEmail');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Create new report
// @route   POST /api/reports
// @access  Private
router.post('/', protect, [
  body('title')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Title must be between 5 and 200 characters'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters'),
  body('category')
    .isIn(['pothole', 'streetlight', 'garbage', 'water_supply', 'drainage', 'traffic', 'noise_pollution', 'air_pollution', 'public_transport', 'road_maintenance', 'park_maintenance', 'other'])
    .withMessage('Invalid category'),
  body('location.coordinates')
    .isArray({ min: 2, max: 2 })
    .withMessage('Coordinates must be an array of [longitude, latitude]'),
  body('location.address')
    .trim()
    .notEmpty()
    .withMessage('Address is required'),
  body('location.city')
    .trim()
    .notEmpty()
    .withMessage('City is required'),
  body('location.state')
    .trim()
    .notEmpty()
    .withMessage('State is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const reportData = {
      ...req.body,
      reportedBy: req.user._id
    };

    // Add AI analysis if provided
    if (req.body.aiAnalysis) {
      reportData.aiAnalysis = req.body.aiAnalysis;
    }

    // Add device metadata if provided
    if (req.body.deviceInfo) {
      reportData.metadata = {
        deviceInfo: req.body.deviceInfo,
        reportMethod: 'mobile_app'
      };
    }

    const report = await Report.create(reportData);

    // Update user stats
    await req.user.updateStats('reportsSubmitted');

    // Populate report data for response
    await report.populate('reportedBy', 'fullName avatar');

    res.status(201).json({
      success: true,
      message: 'Report created successfully',
      data: { report }
    });

  } catch (error) {
    logger.error('Report creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during report creation'
    });
  }
});

// @desc    Get all reports with filtering and pagination
// @route   GET /api/reports
// @access  Public
router.get('/', optionalAuth, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('category').optional().isIn(['pothole', 'streetlight', 'garbage', 'water_supply', 'drainage', 'traffic', 'noise_pollution', 'air_pollution', 'public_transport', 'road_maintenance', 'park_maintenance', 'other']),
  query('status').optional().isIn(['submitted', 'under_review', 'in_progress', 'resolved', 'rejected', 'duplicate']),
  query('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
  query('city').optional().trim(),
  query('state').optional().trim(),
  query('latitude').optional().isFloat({ min: -90, max: 90 }),
  query('longitude').optional().isFloat({ min: -180, max: 180 }),
  query('radius').optional().isInt({ min: 100, max: 50000 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build query
    let query = { isActive: true };

    // Filter by category
    if (req.query.category) {
      query.category = req.query.category;
    }

    // Filter by status
    if (req.query.status) {
      query.status = req.query.status;
    }

    // Filter by priority
    if (req.query.priority) {
      query.priority = req.query.priority;
    }

    // Filter by location
    if (req.query.city) {
      query['location.city'] = new RegExp(req.query.city, 'i');
    }
    if (req.query.state) {
      query['location.state'] = new RegExp(req.query.state, 'i');
    }

    // Geospatial query for nearby reports
    if (req.query.latitude && req.query.longitude) {
      const radius = parseInt(req.query.radius) || 5000; // Default 5km
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(req.query.longitude), parseFloat(req.query.latitude)]
          },
          $maxDistance: radius
        }
      };
    }

    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) {
        query.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        query.createdAt.$lte = new Date(req.query.endDate);
      }
    }

    // Execute query
    const reports = await Report.find(query)
      .populate('reportedBy', 'fullName avatar')
      .populate('assignedTo.officer', 'fullName')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Get total count for pagination
    const total = await Report.countDocuments(query);

    res.json({
      success: true,
      data: {
        reports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    logger.error('Reports fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching reports'
    });
  }
});

// @desc    Get single report by ID
// @route   GET /api/reports/:id
// @access  Public
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id)
      .populate('reportedBy', 'fullName avatar city state')
      .populate('assignedTo.officer', 'fullName')
      .populate('comments.user', 'fullName avatar')
      .populate('timeline.updatedBy', 'fullName');

    if (!report || !report.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Increment view count if user is viewing
    if (req.user && !req.user._id.equals(report.reportedBy._id)) {
      await report.incrementViews();
    }

    res.json({
      success: true,
      data: { report }
    });

  } catch (error) {
    logger.error('Report fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching report'
    });
  }
});

// @desc    Update report status (Admin/Moderator only)
// @route   PUT /api/reports/:id/status
// @access  Private (Admin/Moderator)
router.put('/:id/status', protect, authorize('admin', 'moderator'), [
  body('status')
    .isIn(['submitted', 'under_review', 'in_progress', 'resolved', 'rejected', 'duplicate'])
    .withMessage('Invalid status'),
  body('description').optional().trim().isLength({ max: 500 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const report = await Report.findById(req.params.id).populate('reportedBy');

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const { status, description, resolutionNotes, resolutionImages } = req.body;

    // Update status with timeline
    await report.updateStatus(status, req.user._id, description);

    // Add resolution details if resolved
    if (status === 'resolved') {
      if (resolutionNotes) {
        report.resolution.resolutionNotes = resolutionNotes;
      }
      if (resolutionImages) {
        report.resolution.resolutionImages = resolutionImages;
      }
      await report.save();

      // Update user stats
      await report.reportedBy.updateStats('reportsResolved');
    }

    // Send email notification to reporter
    try {
      await sendReportStatusEmail(report.reportedBy, report, status);
    } catch (emailError) {
      logger.error('Status update email failed:', emailError);
    }

    res.json({
      success: true,
      message: 'Report status updated successfully',
      data: { report }
    });

  } catch (error) {
    logger.error('Report status update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during status update'
    });
  }
});

// @desc    Add comment to report
// @route   POST /api/reports/:id/comments
// @access  Private
router.post('/:id/comments', protect, [
  body('text')
    .trim()
    .isLength({ min: 1, max: 500 })
    .withMessage('Comment must be between 1 and 500 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    const isOfficial = ['admin', 'moderator'].includes(req.user.role);
    await report.addComment(req.user._id, req.body.text, isOfficial);

    // Populate the new comment
    await report.populate('comments.user', 'fullName avatar');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      data: { 
        comment: report.comments[report.comments.length - 1]
      }
    });

  } catch (error) {
    logger.error('Comment creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding comment'
    });
  }
});

// @desc    Vote on report
// @route   POST /api/reports/:id/vote
// @access  Private
router.post('/:id/vote', protect, [
  body('voteType')
    .isIn(['upvote', 'downvote', 'remove'])
    .withMessage('Vote type must be upvote, downvote, or remove')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const report = await Report.findById(req.params.id);

    if (!report) {
      return res.status(404).json({
        success: false,
        message: 'Report not found'
      });
    }

    // Can't vote on own report
    if (report.reportedBy.equals(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'Cannot vote on your own report'
      });
    }

    await report.addVote(req.user._id, req.body.voteType);

    res.json({
      success: true,
      message: 'Vote recorded successfully',
      data: { 
        voteCount: report.voteCount
      }
    });

  } catch (error) {
    logger.error('Vote error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while recording vote'
    });
  }
});

// @desc    Get user's reports
// @route   GET /api/reports/user/my-reports
// @access  Private
router.get('/user/my-reports', protect, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const reports = await Report.find({ 
      reportedBy: req.user._id,
      isActive: true 
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

    const total = await Report.countDocuments({ 
      reportedBy: req.user._id,
      isActive: true 
    });

    res.json({
      success: true,
      data: {
        reports,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    logger.error('User reports fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching user reports'
    });
  }
});

// @desc    Get nearby reports
// @route   GET /api/reports/nearby
// @access  Public
router.get('/nearby', optionalAuth, [
  query('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required'),
  query('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required'),
  query('radius').optional().isInt({ min: 100, max: 50000 }).withMessage('Radius must be between 100m and 50km')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { latitude, longitude, radius = 5000 } = req.query;

    const reports = await Report.findNearby(
      parseFloat(longitude), 
      parseFloat(latitude), 
      parseInt(radius)
    )
    .populate('reportedBy', 'fullName avatar')
    .limit(50);

    res.json({
      success: true,
      data: { reports }
    });

  } catch (error) {
    logger.error('Nearby reports fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching nearby reports'
    });
  }
});

// @desc    Get report statistics
// @route   GET /api/reports/stats
// @access  Public
router.get('/stats', async (req, res) => {
  try {
    const { city, state } = req.query;

    let matchQuery = { isActive: true };
    if (city) matchQuery['location.city'] = city;
    if (state) matchQuery['location.state'] = state;

    const stats = await Report.aggregate([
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
          }
        }
      }
    ]);

    const categoryStats = await Report.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalReports: 0,
          resolvedReports: 0,
          inProgressReports: 0,
          pendingReports: 0
        },
        byCategory: categoryStats
      }
    });

  } catch (error) {
    logger.error('Report stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching statistics'
    });
  }
});

module.exports = router;
