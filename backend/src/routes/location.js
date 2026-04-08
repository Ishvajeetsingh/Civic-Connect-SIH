const express = require('express');
const { body, validationResult } = require('express-validator');
const { protect, createRateLimit } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = express.Router();

// Rate limiting for location operations
const locationRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // 100 requests per window
  message: 'Too many location requests, please try again later'
});

// @desc    Get location suggestions
// @route   GET /api/location/suggestions
// @access  Public
router.get('/suggestions', locationRateLimit, async (req, res) => {
  try {
    const { query } = req.query;
    
    if (!query || query.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Query must be at least 2 characters long'
      });
    }

    // Mock location suggestions - in production, integrate with Google Places API
    const mockSuggestions = [
      { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
      { city: 'Delhi', state: 'Delhi', country: 'India' },
      { city: 'Bangalore', state: 'Karnataka', country: 'India' },
      { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
      { city: 'Kolkata', state: 'West Bengal', country: 'India' }
    ].filter(location => 
      location.city.toLowerCase().includes(query.toLowerCase()) ||
      location.state.toLowerCase().includes(query.toLowerCase())
    );

    res.json({
      success: true,
      data: mockSuggestions
    });
  } catch (error) {
    logger.error('Location suggestions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

// @desc    Validate coordinates
// @route   POST /api/location/validate
// @access  Public
router.post('/validate', [
  locationRateLimit,
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Invalid latitude'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Invalid longitude')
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

    const { latitude, longitude } = req.body;

    res.json({
      success: true,
      data: {
        latitude,
        longitude,
        valid: true
      },
      message: 'Coordinates are valid'
    });
  } catch (error) {
    logger.error('Validate coordinates error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
});

module.exports = router;
