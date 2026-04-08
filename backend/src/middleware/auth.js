const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const logger = require('../utils/logger');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in headers
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Get user from token
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is not valid. User not found.'
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Account has been deactivated.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token has expired.'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Server error during authentication.'
    });
  }
};

// Grant access to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Please login first.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`
      });
    }

    next();
  };
};

// Optional authentication - doesn't fail if no token
const optionalAuth = async (req, res, next) => {
  try {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');
      
      if (user && user.isActive) {
        req.user = user;
      }
    }

    next();
  } catch (error) {
    // Continue without user if token is invalid
    next();
  }
};

// Check if user is verified
const requireVerification = (req, res, next) => {
  if (!req.user.isVerified) {
    return res.status(403).json({
      success: false,
      message: 'Please verify your email address to access this resource.'
    });
  }
  next();
};

// In-memory store for rate limiting (replace Redis)
const rateLimitStore = new Map();

// Create rate limit middleware
const createRateLimit = (options = {}) => {
  const defaultOptions = {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: {
      success: false,
      message: 'Too many requests from this IP, please try again later.'
    },
    standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
    // Use in-memory store instead of Redis
    store: {
      incr: (key) => {
        const now = Date.now();
        const windowStart = now - defaultOptions.windowMs;
        
        // Clean old entries
        for (const [storeKey, data] of rateLimitStore.entries()) {
          if (data.resetTime < now) {
            rateLimitStore.delete(storeKey);
          }
        }
        
        // Get or create entry
        let entry = rateLimitStore.get(key);
        if (!entry || entry.resetTime < now) {
          entry = {
            count: 0,
            resetTime: now + defaultOptions.windowMs
          };
        }
        
        entry.count++;
        rateLimitStore.set(key, entry);
        
        return Promise.resolve({
          totalHits: entry.count,
          resetTime: new Date(entry.resetTime)
        });
      },
      decrement: (key) => {
        const entry = rateLimitStore.get(key);
        if (entry && entry.count > 0) {
          entry.count--;
          rateLimitStore.set(key, entry);
        }
        return Promise.resolve();
      },
      resetKey: (key) => {
        rateLimitStore.delete(key);
        return Promise.resolve();
      }
    },
    ...options
  };

  return rateLimit(defaultOptions);
};

// Rate limiting for sensitive operations
const sensitiveOperationLimit = (req, res, next) => {
  // This would typically use Redis to track attempts
  // For now, we'll just pass through
  next();
};

module.exports = {
  protect,
  authorize,
  optionalAuth,
  requireVerification,
  sensitiveOperationLimit,
  createRateLimit
};
