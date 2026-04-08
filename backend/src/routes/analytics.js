const express = require('express');
const { protect, authorize, createRateLimit } = require('../middleware/auth');
const Report = require('../models/Report');
const User = require('../models/User');
const logger = require('../utils/logger');

const router = express.Router();

// Rate limiting for analytics operations
const analyticsRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 50 requests per window
  message: 'Too many analytics requests, please try again later'
});

// @desc    Get basic analytics
// @route   GET /api/analytics/basic
// @access  Private
router.get('/basic', protect, analyticsRateLimit, async (req, res) => {
  try {
    const totalReports = await Report.countDocuments();
    const userReports = await Report.countDocuments({ reportedBy: req.user.id });
    const pendingReports = await Report.countDocuments({ 
      reportedBy: req.user.id, 
      status: 'pending' 
    });

    res.json({
      success: true,
      data: {
        totalReports,
        userReports,
        pendingReports
      }
    });
  } catch (error) {
    logger.error('Basic analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get report trends (admin only)
// @route   GET /api/analytics/trends
// @access  Private/Admin
router.get('/trends', protect, authorize('admin'), analyticsRateLimit, async (req, res) => {
  try {
    const { days = 30 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const reports = await Report.aggregate([
      {
        $match: {
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    res.json({
      success: true,
      data: reports
    });
  } catch (error) {
    logger.error('Trends analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
