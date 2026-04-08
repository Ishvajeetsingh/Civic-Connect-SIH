const mongoose = require('mongoose');
const logger = require('../utils/logger');

const connectDB = async () => {
  try {
    // Determine database name based on environment - use existing CivicVoice database
    const dbName = process.env.NODE_ENV === 'test' ? 'CivicVoiceTest' : 'CivicVoice';
    const mongoUri = process.env.MONGO_URI + dbName;
    
    const conn = await mongoose.connect(mongoUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      dbName: dbName
    });

    logger.info(`MongoDB Connected: ${conn.connection.host}`, {
      database: conn.connection.name,
      port: conn.connection.port,
      uri: mongoUri
    });

    // Initialize database indexes and collections
    await initializeDatabase();

    // Connection event listeners
    mongoose.connection.on('connected', () => {
      logger.info('Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
      logger.error('Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('Mongoose disconnected from MongoDB');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      try {
        await mongoose.connection.close();
        logger.info('MongoDB connection closed through app termination');
        process.exit(0);
      } catch (error) {
        logger.error('Error during MongoDB disconnection:', error);
        process.exit(1);
      }
    });

    return conn;
  } catch (error) {
    logger.error('Database connection failed:', error);
    process.exit(1);
  }
};

// Initialize database with proper indexes and collections
const initializeDatabase = async () => {
  try {
    logger.info('Initializing database collections and indexes...');

    // Import models to ensure they're registered
    require('../models/User');
    require('../models/Report');
    require('../models/Community');
    require('../models/Message');

    // Create indexes for better performance
    const db = mongoose.connection.db;

    // Users collection indexes
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    await db.collection('users').createIndex({ phone: 1 }, { sparse: true });
    await db.collection('users').createIndex({ 'location.city': 1, 'location.state': 1 });
    await db.collection('users').createIndex({ isActive: 1 });
    await db.collection('users').createIndex({ createdAt: -1 });

    // Reports collection indexes
    await db.collection('reports').createIndex({ 'location.coordinates': '2dsphere' });
    await db.collection('reports').createIndex({ status: 1 });
    await db.collection('reports').createIndex({ category: 1 });
    await db.collection('reports').createIndex({ reportedBy: 1 });
    await db.collection('reports').createIndex({ createdAt: -1 });
    await db.collection('reports').createIndex({ 'location.city': 1, 'location.state': 1 });

    // Communities collection indexes
    await db.collection('communities').createIndex({ 'location.city': 1, 'location.state': 1 });
    await db.collection('communities').createIndex({ createdBy: 1 });
    await db.collection('communities').createIndex({ isActive: 1 });
    await db.collection('communities').createIndex({ createdAt: -1 });

    // Messages collection indexes
    await db.collection('messages').createIndex({ chatId: 1, createdAt: -1 });
    await db.collection('messages').createIndex({ sender: 1 });
    await db.collection('messages').createIndex({ createdAt: -1 });

    logger.info('Database indexes created successfully');
  } catch (error) {
    logger.error('Error initializing database:', error);
    // Don't exit process, just log the error
  }
};

// Database health check
const checkDBHealth = async () => {
  try {
    const state = mongoose.connection.readyState;
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting'
    };

    return {
      status: states[state],
      database: mongoose.connection.name,
      host: mongoose.connection.host,
      port: mongoose.connection.port
    };
  } catch (error) {
    logger.error('Database health check failed:', error);
    return {
      status: 'error',
      error: error.message
    };
  }
};

module.exports = { connectDB, checkDBHealth, initializeDatabase };
