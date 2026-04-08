const express = require('express');
const { body, validationResult } = require('express-validator');
const Community = require('../models/Community');
const { protect, authorize, createRateLimit } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Rate limiting for community operations
const communityRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // 30 requests per window
  message: 'Too many community requests, please try again later'
});

// @desc    Get all communities
// @route   GET /api/communities
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, location } = req.query;
    const query = { isActive: true };
    
    if (location) {
      query['location.city'] = new RegExp(location, 'i');
    }

    const communities = await Community.find(query)
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Community.countDocuments(query);

    res.json({
      success: true,
      data: communities,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    logger.error('Get communities error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Create new community
// @route   POST /api/communities
// @access  Private
router.post('/', [
  protect,
  communityRateLimit,
  body('name').notEmpty().isLength({ min: 3, max: 100 }).withMessage('Name must be between 3 and 100 characters'),
  body('description').notEmpty().isLength({ min: 10, max: 500 }).withMessage('Description must be between 10 and 500 characters'),
  body('location.city').notEmpty().withMessage('City is required'),
  body('location.state').notEmpty().withMessage('State is required')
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

    const communityData = {
      ...req.body,
      createdBy: req.user.id
    };

    const community = await Community.create(communityData);
    await community.populate('createdBy', 'name');

    res.status(201).json({
      success: true,
      data: community,
      message: 'Community created successfully'
    });
  } catch (error) {
    logger.error('Create community error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Get community by ID
// @route   GET /api/communities/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const community = await Community.findById(req.params.id)
      .populate('createdBy', 'name')
      .populate('members', 'name');

    if (!community || !community.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Community not found'
      });
    }

    res.json({
      success: true,
      data: community
    });
  } catch (error) {
    logger.error('Get community error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
