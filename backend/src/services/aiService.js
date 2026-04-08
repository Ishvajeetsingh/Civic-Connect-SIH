const axios = require('axios');
const logger = require('../utils/logger');

class AIService {
  constructor() {
    this.geminiApiKey = process.env.GEMINI_API_KEY;
    this.baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent';
  }

  async generateAIResponse(context) {
    try {
      const { userMessage, conversationHistory, userLocation, userProfile } = context;

      // Build context-aware prompt
      const systemPrompt = this.buildSystemPrompt(userProfile, userLocation);
      const conversationContext = this.buildConversationContext(conversationHistory);
      
      const fullPrompt = `${systemPrompt}

${conversationContext}

User: ${userMessage}`;

      // Prepare request body for Gemini API
      const requestBody = {
        contents: [{
          parts: [{
            text: fullPrompt
          }]
        }],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        }
      };

      // Make API request to Gemini
      const response = await axios.post(
        `${this.baseUrl}?key=${this.geminiApiKey}`,
        requestBody,
        {
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      // Extract AI response
      const aiResponse = response.data.candidates[0].content.parts[0].text;

      logger.info('AI response generated successfully', {
        userMessage: userMessage.substring(0, 100),
        responseLength: aiResponse.length
      });

      return aiResponse;

    } catch (error) {
      logger.error('AI response generation failed:', {
        error: error.message,
        userMessage: context.userMessage?.substring(0, 100)
      });
      
      // Return fallback response
      return this.getFallbackResponse(context.userMessage);
    }
  }

  buildSystemPrompt(userProfile, userLocation) {
    const locationInfo = userLocation ? 
      `${userLocation.city}, ${userLocation.state}` : 
      `${userProfile.city}, ${userProfile.state}`;

    return `You are CivicVoice AI, a helpful assistant for civic engagement and community issues in India.

CONTEXT:
- User Location: ${locationInfo}
- User Profile: ${userProfile.fullName || 'Citizen'}

CAPABILITIES:
- Help with civic issue reporting and tracking
- Provide information about local government services
- Assist with community engagement
- Analyze civic problems and suggest solutions
- Guide users through proper reporting procedures

GUIDELINES:
- Be helpful, accurate, and civic-minded
- Provide actionable advice for civic issues
- Suggest appropriate authorities for different problems
- Encourage community participation
- Use simple, clear language
- Be culturally sensitive to Indian context

RESPONSE FORMAT:
- Keep responses concise but informative
- Provide specific next steps when possible
- Include relevant contact information if available
- Suggest follow-up actions`;
  }

  buildConversationContext(conversationHistory) {
    if (!conversationHistory || conversationHistory.length === 0) {
      return 'CONVERSATION: This is the start of a new conversation.';
    }

    const recentMessages = conversationHistory.slice(-5); // Last 5 messages for context
    const contextMessages = recentMessages.map((msg, index) => {
      const role = msg.aiContext?.isAiGenerated ? 'Assistant' : 'User';
      return `${role}: ${msg.content.text}`;
    }).join('\n');

    return `CONVERSATION HISTORY:\n${contextMessages}`;
  }

  getFallbackResponse(userMessage) {
    const fallbackResponses = [
      "I'm here to help with your civic concerns. Could you please provide more details about the issue you're facing?",
      "I understand you need assistance with a civic matter. Let me help you find the right solution or authority to contact.",
      "Thank you for reaching out. I'm designed to help with civic issues and community concerns. How can I assist you today?",
      "I'm experiencing some technical difficulties, but I'm still here to help. Could you please rephrase your question about the civic issue?"
    ];

    // Simple keyword matching for better fallback responses
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('report') || lowerMessage.includes('complaint')) {
      return "I can help you with reporting civic issues. Please describe the problem, location, and any relevant details so I can guide you through the proper reporting process.";
    }
    
    if (lowerMessage.includes('pothole') || lowerMessage.includes('road')) {
      return "For road-related issues like potholes, you should contact your local Municipal Corporation or Public Works Department. I can help you prepare a detailed report with photos and location information.";
    }
    
    if (lowerMessage.includes('garbage') || lowerMessage.includes('waste')) {
      return "For waste management issues, contact your local Municipal Corporation's Solid Waste Management department. I can help you document the issue properly for faster resolution.";
    }

    return fallbackResponses[Math.floor(Math.random() * fallbackResponses.length)];
  }

  async generateStandardizedReport(reportData) {
    try {
      const { title, description, category, location, images } = reportData;
      
      const reportPrompt = `Generate a standardized civic report based on the following information:

REPORT DETAILS:
Title: ${title}
Description: ${description}
Category: ${category}
Location: ${location.address}, ${location.city}, ${location.state}
Coordinates: ${location.coordinates[1]}, ${location.coordinates[0]}

REQUIREMENTS:
1. Provide a professional summary
2. Classify the severity (Low/Medium/High/Critical)
3. Suggest appropriate department/authority
4. Estimate resolution timeframe
5. Recommend immediate actions
6. List required documentation

Format the response as a structured report suitable for municipal authorities.`;

      const response = await this.generateAIResponse({
        userMessage: reportPrompt,
        conversationHistory: [],
        userLocation: location,
        userProfile: { city: location.city, state: location.state }
      });

      return {
        aiAnalysis: response,
        generatedAt: new Date(),
        model: 'gemini-pro'
      };

    } catch (error) {
      logger.error('Standardized report generation failed:', error);
      throw new Error('Failed to generate standardized report');
    }
  }

  async analyzeImage(imageData, context) {
    try {
      // Note: This would require Gemini Vision API for image analysis
      // For now, return a placeholder response
      logger.info('Image analysis requested', { context });
      
      return {
        analysis: "Image analysis feature will be implemented with Gemini Vision API",
        confidence: 0.0,
        detectedIssues: [],
        suggestedCategory: 'other'
      };
    } catch (error) {
      logger.error('Image analysis failed:', error);
      throw new Error('Failed to analyze image');
    }
  }
}

module.exports = AIService;
