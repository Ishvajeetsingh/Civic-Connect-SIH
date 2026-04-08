const express = require('express');
const mongoose = require('mongoose');
const { checkDBHealth } = require('../config/database');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Comprehensive health check
// @route   GET /api/health
// @access  Public
router.get('/', async (req, res) => {
  try {
    const healthCheck = {
      success: true,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
      version: '1.0.0',
      services: {}
    };

    // Check database connection
    try {
      const dbHealth = await checkDBHealth();
      healthCheck.services.database = {
        status: dbHealth.status,
        connected: mongoose.connection.readyState === 1,
        host: dbHealth.host,
        port: dbHealth.port,
        database: dbHealth.database
      };
    } catch (error) {
      healthCheck.services.database = {
        status: 'error',
        connected: false,
        error: error.message
      };
      healthCheck.success = false;
    }

    // Check memory usage
    const memUsage = process.memoryUsage();
    healthCheck.services.memory = {
      status: 'ok',
      usage: {
        rss: `${Math.round(memUsage.rss / 1024 / 1024)} MB`,
        heapTotal: `${Math.round(memUsage.heapTotal / 1024 / 1024)} MB`,
        heapUsed: `${Math.round(memUsage.heapUsed / 1024 / 1024)} MB`,
        external: `${Math.round(memUsage.external / 1024 / 1024)} MB`
      }
    };

    // Overall status
    const statusCode = healthCheck.success ? 200 : 503;
    
    res.status(statusCode).json(healthCheck);
  } catch (error) {
    logger.error('Health check error:', error);
    res.status(503).json({
      success: false,
      message: 'Health check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// @desc    Database-specific health check
// @route   GET /api/health/database
// @access  Public
router.get('/database', async (req, res) => {
  try {
    const dbHealth = await checkDBHealth();
    
    // Test a simple database operation
    const testQuery = await mongoose.connection.db.admin().ping();
    
    res.json({
      success: true,
      database: {
        ...dbHealth,
        ping: testQuery ? 'ok' : 'failed',
        collections: await mongoose.connection.db.listCollections().toArray()
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('Database health check error:', error);
    res.status(503).json({
      success: false,
      message: 'Database health check failed',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

module.exports = router;
