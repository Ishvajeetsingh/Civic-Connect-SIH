const logger = require('../utils/logger');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Store active connections
const activeConnections = new Map();

// Socket authentication middleware
const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    
    if (!user || !user.isActive) {
      return next(new Error('Authentication error: Invalid user'));
    }

    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (error) {
    logger.error('Socket authentication error:', error);
    next(new Error('Authentication error'));
  }
};

// Handle socket connections
const handleConnection = (io) => {
  // Apply authentication middleware
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    logger.info(`User connected: ${socket.user.name} (${socket.userId})`);
    
    // Store active connection
    activeConnections.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      connectedAt: new Date()
    });

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Handle joining chat rooms
    socket.on('join_chat', (chatId) => {
      socket.join(`chat_${chatId}`);
      logger.info(`User ${socket.userId} joined chat ${chatId}`);
    });

    // Handle leaving chat rooms
    socket.on('leave_chat', (chatId) => {
      socket.leave(`chat_${chatId}`);
      logger.info(`User ${socket.userId} left chat ${chatId}`);
    });

    // Handle new chat messages
    socket.on('send_message', (data) => {
      const { chatId, message, type = 'text' } = data;
      
      // Broadcast message to all users in the chat room
      socket.to(`chat_${chatId}`).emit('new_message', {
        chatId,
        message,
        type,
        sender: {
          id: socket.userId,
          name: socket.user.name
        },
        timestamp: new Date()
      });

      logger.info(`Message sent in chat ${chatId} by user ${socket.userId}`);
    });

    // Handle typing indicators
    socket.on('typing_start', (chatId) => {
      socket.to(`chat_${chatId}`).emit('user_typing', {
        userId: socket.userId,
        userName: socket.user.name,
        chatId
      });
    });

    socket.on('typing_stop', (chatId) => {
      socket.to(`chat_${chatId}`).emit('user_stopped_typing', {
        userId: socket.userId,
        chatId
      });
    });

    // Handle report updates (for real-time notifications)
    socket.on('subscribe_reports', () => {
      socket.join('reports_updates');
      logger.info(`User ${socket.userId} subscribed to report updates`);
    });

    socket.on('unsubscribe_reports', () => {
      socket.leave('reports_updates');
      logger.info(`User ${socket.userId} unsubscribed from report updates`);
    });

    // Handle location sharing for community features
    socket.on('share_location', (locationData) => {
      const { latitude, longitude, accuracy } = locationData;
      
      // Broadcast location to nearby users (implement geofencing logic as needed)
      socket.broadcast.emit('user_location_update', {
        userId: socket.userId,
        userName: socket.user.name,
        location: { latitude, longitude, accuracy },
        timestamp: new Date()
      });
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`User disconnected: ${socket.user.name} (${socket.userId}) - Reason: ${reason}`);
      
      // Remove from active connections
      activeConnections.delete(socket.userId);
      
      // Notify other users in chat rooms about user going offline
      socket.broadcast.emit('user_offline', {
        userId: socket.userId,
        userName: socket.user.name
      });
    });

    // Handle connection errors
    socket.on('error', (error) => {
      logger.error(`Socket error for user ${socket.userId}:`, error);
    });

    // Send welcome message
    socket.emit('connected', {
      message: 'Successfully connected to CivicVoice',
      userId: socket.userId,
      timestamp: new Date()
    });
  });
};

// Utility functions for emitting events from other parts of the application
const emitToUser = (io, userId, event, data) => {
  io.to(`user_${userId}`).emit(event, data);
};

const emitToChat = (io, chatId, event, data) => {
  io.to(`chat_${chatId}`).emit(event, data);
};

const emitToAllUsers = (io, event, data) => {
  io.emit(event, data);
};

const emitReportUpdate = (io, reportData) => {
  io.to('reports_updates').emit('report_updated', reportData);
};

// Get active connections count
const getActiveConnectionsCount = () => {
  return activeConnections.size;
};

// Get active users
const getActiveUsers = () => {
  return Array.from(activeConnections.values()).map(conn => ({
    userId: conn.user._id,
    userName: conn.user.name,
    connectedAt: conn.connectedAt
  }));
};

module.exports = {
  handleConnection,
  emitToUser,
  emitToChat,
  emitToAllUsers,
  emitReportUpdate,
  getActiveConnectionsCount,
  getActiveUsers
};
