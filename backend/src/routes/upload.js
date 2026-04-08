const express = require('express');
const { protect, createRateLimit } = require('../middleware/auth');
const uploadService = require('../services/uploadService');
const logger = require('../utils/logger');

const router = express.Router();

// Rate limiting for upload operations
const uploadRateLimit = createRateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 uploads per window
  message: 'Too many upload requests, please try again later'
});

// @desc    Upload single file
// @route   POST /api/upload/single
// @access  Private
router.post('/single', protect, uploadRateLimit, (req, res) => {
  const upload = uploadService.getMulterConfig().single('file');
  
  upload(req, res, (err) => {
    if (err) {
      logger.error('Upload error:', err);
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed'
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    res.json({
      success: true,
      data: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        url: `/uploads/${req.file.filename}`
      },
      message: 'File uploaded successfully'
    });
  });
});

// @desc    Upload multiple files
// @route   POST /api/upload/multiple
// @access  Private
router.post('/multiple', protect, uploadRateLimit, (req, res) => {
  const upload = uploadService.getMulterConfig().array('files', 5);
  
  upload(req, res, (err) => {
    if (err) {
      logger.error('Multiple upload error:', err);
      return res.status(400).json({
        success: false,
        message: err.message || 'File upload failed'
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No files uploaded'
      });
    }

    const files = req.files.map(file => ({
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimetype: file.mimetype,
      url: `/uploads/${file.filename}`
    }));

    res.json({
      success: true,
      data: files,
      message: `${files.length} files uploaded successfully`
    });
  });
});

module.exports = router;
