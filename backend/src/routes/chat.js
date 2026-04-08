const express = require('express');
const { body, validationResult, query } = require('express-validator');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');
const { generateAIResponse } = require('../services/aiService');
const logger = require('../utils/logger');

const router = express.Router();

// @desc    Send message to AI chat
// @route   POST /api/chat/message
// @access  Private
router.post('/message', protect, [
  body('content.text')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be between 1 and 2000 characters'),
  body('conversationId')
    .optional()
    .isString()
    .withMessage('Conversation ID must be a string'),
  body('location')
    .optional()
    .isObject()
    .withMessage('Location must be an object'),
  body('attachments')
    .optional()
    .isArray()
    .withMessage('Attachments must be an array')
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

    const { content, conversationId, location, attachments } = req.body;
    
    // Generate conversation ID if not provided
    const chatId = conversationId || `chat_${req.user._id}_${Date.now()}`;

    // Create user message
    const userMessage = await Message.create({
      conversationId: chatId,
      sender: req.user._id,
      content: {
        text: content.text,
        type: content.type || 'text',
        metadata: {
          language: content.language || 'en'
        }
      },
      location: location,
      attachments: attachments || []
    });

    // Get conversation context
    const recentMessages = await Message.getConversationMessages(chatId, 1, 10);
    
    // Generate AI response
    const aiResponseText = await generateAIResponse({
      userMessage: content.text,
      conversationHistory: recentMessages,
      userLocation: location,
      userProfile: {
        id: req.user._id,
        city: req.user.city,
        state: req.user.state,
        preferences: req.user.preferences
      }
    });

    // Create AI response message
    const aiMessage = await Message.create({
      conversationId: chatId,
      sender: req.user._id, // AI messages are associated with the user for conversation tracking
      content: {
        text: aiResponseText,
        type: 'ai_response',
        metadata: {
          language: content.language || 'en'
        }
      },
      aiContext: {
        isAiGenerated: true,
        model: 'gemini-pro',
        processingTime: Date.now() - userMessage.createdAt
      }
    });

    // Populate messages for response
    await userMessage.populate('sender', 'fullName avatar');
    await aiMessage.populate('sender', 'fullName avatar');

    res.status(201).json({
      success: true,
      message: 'Messages sent successfully',
      data: {
        conversationId: chatId,
        userMessage,
        aiMessage
      }
    });

  } catch (error) {
    logger.error('Chat message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while processing message'
    });
  }
});

// @desc    Get conversation messages
// @route   GET /api/chat/conversation/:conversationId
// @access  Private
router.get('/conversation/:conversationId', protect, [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100')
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

    const { conversationId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    // Verify user has access to this conversation
    const messageCount = await Message.countDocuments({
      conversationId,
      sender: req.user._id
    });

    if (messageCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    const messages = await Message.getConversationMessages(conversationId, page, limit);

    // Mark messages as read
    const unreadMessages = messages.filter(msg => 
      !msg.readBy.some(read => read.user.equals(req.user._id))
    );

    for (const message of unreadMessages) {
      await message.markAsRead(req.user._id);
    }

    res.json({
      success: true,
      data: {
        messages: messages.reverse(), // Reverse to show oldest first
        pagination: {
          page,
          limit,
          hasMore: messages.length === limit
        }
      }
    });

  } catch (error) {
    logger.error('Conversation fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching conversation'
    });
  }
});

// @desc    Get user's conversations
// @route   GET /api/chat/conversations
// @access  Private
router.get('/conversations', protect, async (req, res) => {
  try {
    const conversations = await Message.aggregate([
      {
        $match: {
          sender: req.user._id,
          isDeleted: false
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: '$conversationId',
          lastMessage: { $first: '$$ROOT' },
          messageCount: { $sum: 1 },
          unreadCount: {
            $sum: {
              $cond: [
                { $in: [req.user._id, '$readBy.user'] },
                0,
                1
              ]
            }
          }
        }
      },
      {
        $sort: { 'lastMessage.createdAt': -1 }
      },
      {
        $limit: 20
      }
    ]);

    res.json({
      success: true,
      data: { conversations }
    });

  } catch (error) {
    logger.error('Conversations fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching conversations'
    });
  }
});

// @desc    Delete conversation
// @route   DELETE /api/chat/conversation/:conversationId
// @access  Private
router.delete('/conversation/:conversationId', protect, async (req, res) => {
  try {
    const { conversationId } = req.params;

    // Verify user owns this conversation
    const messageCount = await Message.countDocuments({
      conversationId,
      sender: req.user._id
    });

    if (messageCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Conversation not found'
      });
    }

    // Soft delete all messages in conversation
    await Message.updateMany(
      { conversationId, sender: req.user._id },
      { 
        isDeleted: true,
        deletedAt: new Date()
      }
    );

    res.json({
      success: true,
      message: 'Conversation deleted successfully'
    });

  } catch (error) {
    logger.error('Conversation deletion error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting conversation'
    });
  }
});

// @desc    Add reaction to message
// @route   POST /api/chat/message/:messageId/reaction
// @access  Private
router.post('/message/:messageId/reaction', protect, [
  body('emoji')
    .isIn(['👍', '👎', '❤️', '😊', '😢', '😡', '🤔'])
    .withMessage('Invalid emoji reaction')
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

    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Verify user has access to this message
    if (!message.sender.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    await message.addReaction(req.user._id, req.body.emoji);

    res.json({
      success: true,
      message: 'Reaction added successfully',
      data: {
        reactionCounts: message.reactionCounts
      }
    });

  } catch (error) {
    logger.error('Message reaction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding reaction'
    });
  }
});

// @desc    Edit message
// @route   PUT /api/chat/message/:messageId
// @access  Private
router.put('/message/:messageId', protect, [
  body('content')
    .trim()
    .isLength({ min: 1, max: 2000 })
    .withMessage('Message must be between 1 and 2000 characters')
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

    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Verify user owns this message
    if (!message.sender.equals(req.user._id)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    // Can't edit AI generated messages
    if (message.aiContext.isAiGenerated) {
      return res.status(400).json({
        success: false,
        message: 'Cannot edit AI generated messages'
      });
    }

    await message.editMessage(req.body.content);

    res.json({
      success: true,
      message: 'Message updated successfully',
      data: { message }
    });

  } catch (error) {
    logger.error('Message edit error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while editing message'
    });
  }
});

// @desc    Get chat statistics
// @route   GET /api/chat/stats
// @access  Private
router.get('/stats', protect, async (req, res) => {
  try {
    const stats = await Message.aggregate([
      {
        $match: {
          sender: req.user._id,
          isDeleted: false
        }
      },
      {
        $group: {
          _id: null,
          totalMessages: { $sum: 1 },
          aiMessages: {
            $sum: { $cond: ['$aiContext.isAiGenerated', 1, 0] }
          },
          conversationsCount: { $addToSet: '$conversationId' }
        }
      },
      {
        $project: {
          totalMessages: 1,
          aiMessages: 1,
          userMessages: { $subtract: ['$totalMessages', '$aiMessages'] },
          conversationsCount: { $size: '$conversationsCount' }
        }
      }
    ]);

    const recentActivity = await Message.aggregate([
      {
        $match: {
          sender: req.user._id,
          isDeleted: false,
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalMessages: 0,
          aiMessages: 0,
          userMessages: 0,
          conversationsCount: 0
        },
        recentActivity
      }
    });

  } catch (error) {
    logger.error('Chat stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching chat statistics'
    });
  }
});

module.exports = router;
