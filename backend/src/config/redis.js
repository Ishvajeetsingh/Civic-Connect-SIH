const redis = require('redis');
const logger = require('../utils/logger');

let redisClient = null;

const connectRedis = async () => {
  try {
    redisClient = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      retry_strategy: (options) => {
        if (options.error && options.error.code === 'ECONNREFUSED') {
          logger.error('Redis server connection refused');
          return new Error('Redis server connection refused');
        }
        if (options.total_retry_time > 1000 * 60 * 60) {
          logger.error('Redis retry time exhausted');
          return new Error('Retry time exhausted');
        }
        if (options.attempt > 10) {
          logger.error('Redis max retry attempts reached');
          return undefined;
        }
        return Math.min(options.attempt * 100, 3000);
      }
    });

    redisClient.on('connect', () => {
      logger.info('Redis client connected');
    });

    redisClient.on('ready', () => {
      logger.info('Redis client ready');
    });

    redisClient.on('error', (err) => {
      logger.error('Redis client error:', err);
    });

    redisClient.on('end', () => {
      logger.warn('Redis client disconnected');
    });

    await redisClient.connect();
    
    // Test connection
    await redisClient.ping();
    logger.info('Redis connection established successfully');

    return redisClient;
  } catch (error) {
    logger.error('Redis connection failed:', error);
    // Don't exit process, allow app to run without Redis
    return null;
  }
};

// Cache operations
const cache = {
  // Set cache with expiration
  set: async (key, value, expireInSeconds = 3600) => {
    try {
      if (!redisClient) return false;
      
      const serializedValue = JSON.stringify(value);
      await redisClient.setEx(key, expireInSeconds, serializedValue);
      return true;
    } catch (error) {
      logger.error('Redis set error:', error);
      return false;
    }
  },

  // Get cache
  get: async (key) => {
    try {
      if (!redisClient) return null;
      
      const value = await redisClient.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Redis get error:', error);
      return null;
    }
  },

  // Delete cache
  del: async (key) => {
    try {
      if (!redisClient) return false;
      
      await redisClient.del(key);
      return true;
    } catch (error) {
      logger.error('Redis delete error:', error);
      return false;
    }
  },

  // Check if key exists
  exists: async (key) => {
    try {
      if (!redisClient) return false;
      
      const result = await redisClient.exists(key);
      return result === 1;
    } catch (error) {
      logger.error('Redis exists error:', error);
      return false;
    }
  },

  // Set cache with pattern-based expiration
  setWithPattern: async (pattern, key, value, expireInSeconds = 3600) => {
    try {
      if (!redisClient) return false;
      
      const fullKey = `${pattern}:${key}`;
      return await cache.set(fullKey, value, expireInSeconds);
    } catch (error) {
      logger.error('Redis setWithPattern error:', error);
      return false;
    }
  },

  // Get cache with pattern
  getWithPattern: async (pattern, key) => {
    try {
      if (!redisClient) return null;
      
      const fullKey = `${pattern}:${key}`;
      return await cache.get(fullKey);
    } catch (error) {
      logger.error('Redis getWithPattern error:', error);
      return null;
    }
  },

  // Delete all keys matching pattern
  deletePattern: async (pattern) => {
    try {
      if (!redisClient) return false;
      
      const keys = await redisClient.keys(`${pattern}:*`);
      if (keys.length > 0) {
        await redisClient.del(keys);
      }
      return true;
    } catch (error) {
      logger.error('Redis deletePattern error:', error);
      return false;
    }
  },

  // Increment counter
  incr: async (key, expireInSeconds = 3600) => {
    try {
      if (!redisClient) return 0;
      
      const result = await redisClient.incr(key);
      if (result === 1) {
        await redisClient.expire(key, expireInSeconds);
      }
      return result;
    } catch (error) {
      logger.error('Redis incr error:', error);
      return 0;
    }
  }
};

// Session operations
const session = {
  // Create session
  create: async (sessionId, userData, expireInSeconds = 86400) => {
    return await cache.setWithPattern('session', sessionId, userData, expireInSeconds);
  },

  // Get session
  get: async (sessionId) => {
    return await cache.getWithPattern('session', sessionId);
  },

  // Update session
  update: async (sessionId, userData, expireInSeconds = 86400) => {
    return await cache.setWithPattern('session', sessionId, userData, expireInSeconds);
  },

  // Delete session
  destroy: async (sessionId) => {
    const fullKey = `session:${sessionId}`;
    return await cache.del(fullKey);
  },

  // Delete all user sessions
  destroyUserSessions: async (userId) => {
    try {
      if (!redisClient) return false;
      
      const keys = await redisClient.keys('session:*');
      for (const key of keys) {
        const sessionData = await cache.get(key);
        if (sessionData && sessionData.userId === userId) {
          await cache.del(key);
        }
      }
      return true;
    } catch (error) {
      logger.error('Redis destroyUserSessions error:', error);
      return false;
    }
  }
};

// Rate limiting operations
const rateLimit = {
  // Check and increment rate limit
  check: async (key, limit, windowInSeconds = 3600) => {
    try {
      if (!redisClient) return { allowed: true, remaining: limit };
      
      const current = await cache.incr(key, windowInSeconds);
      const remaining = Math.max(0, limit - current);
      
      return {
        allowed: current <= limit,
        remaining: remaining,
        resetTime: Date.now() + (windowInSeconds * 1000)
      };
    } catch (error) {
      logger.error('Redis rate limit error:', error);
      return { allowed: true, remaining: limit };
    }
  }
};

// Health check
const checkRedisHealth = async () => {
  try {
    if (!redisClient) {
      return { status: 'disconnected', error: 'Redis client not initialized' };
    }
    
    await redisClient.ping();
    return { status: 'connected' };
  } catch (error) {
    return { status: 'error', error: error.message };
  }
};

// Graceful shutdown
const closeRedis = async () => {
  try {
    if (redisClient) {
      await redisClient.quit();
      logger.info('Redis connection closed');
    }
  } catch (error) {
    logger.error('Error closing Redis connection:', error);
  }
};

module.exports = {
  connectRedis,
  cache,
  session,
  rateLimit,
  checkRedisHealth,
  closeRedis,
  getClient: () => redisClient
};
