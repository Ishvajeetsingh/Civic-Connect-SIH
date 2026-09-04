import axios from 'axios';
import * as Location from 'expo-location';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface ChatContextData {
  location?: Location.LocationObject;
  recentReports: string[];
  conversationHistory: Message[];
  currentTopic?: string;
}

export interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
  }>;
}

export class GeminiApiService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  private detectLanguage(text: string): string {
    // Simple language detection based on script
    const hindiPattern = /[\u0900-\u097F]/;
    const englishPattern = /[a-zA-Z]/;
    
    if (hindiPattern.test(text)) {
      return 'hindi';
    } else if (englishPattern.test(text)) {
      return 'english';
    }
    return 'english'; // default
  }

  private getLanguageInstruction(userMessage: string): string {
    const detectedLanguage = this.detectLanguage(userMessage);
    
    if (detectedLanguage === 'hindi') {
      return `IMPORTANT: The user is communicating in Hindi. You MUST respond in Hindi (हिंदी) only. Use proper Devanagari script and natural Hindi expressions.`;
    } else {
      return `IMPORTANT: The user is communicating in English. You MUST respond in English only.`;
    }
  }

  async generateContent(prompt: string): Promise<string> {
    try {
      const response = await axios.post<GeminiResponse>(
        GEMINI_API_URL,
        {
          contents: [
            {
              parts: [
                {
                  text: prompt
                }
              ]
            }
          ]
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': this.apiKey,
          },
        }
      );

      if (response.data.candidates && response.data.candidates.length > 0) {
        const candidate = response.data.candidates[0];
        if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
          return candidate.content.parts[0].text;
        }
      }

      throw new Error('No valid response from Gemini API');
    } catch (error: unknown) {
      console.error('Gemini API Error:', error);
      if (axios.isAxiosError(error)) {
        if (error.response?.status === 401) {
          throw new Error('Invalid API key. Please check your Gemini API key.');
        } else if (error.response?.status === 429) {
          throw new Error('API rate limit exceeded. Please try again later.');
        } else if (error.response?.data?.error?.message) {
          throw new Error(`API Error: ${error.response.data.error.message}`);
        }
      }
      throw new Error('Failed to get response from AI assistant. Please try again.');
    }
  }

  async generateCivicResponse(userMessage: string): Promise<string> {
    const languageInstruction = this.getLanguageInstruction(userMessage);
    
    const systemPrompt = `You are a helpful AI assistant for a civic engagement app called CivicVoice. 
    Your role is to help citizens report civic issues, understand local governance, and engage with their community.
    
    ${languageInstruction}
    
    When users report problems like potholes, broken streetlights, water issues, etc., provide helpful responses that:
    1. Acknowledge their concern
    2. Ask relevant follow-up questions (location, urgency, details)
    3. Suggest next steps or who to contact
    4. Offer encouragement for civic participation
    
    Keep responses concise, helpful, and encouraging. Focus on civic issues and community engagement.
    
    User message: ${userMessage}`;

    return this.generateContent(systemPrompt);
  }

  async generateContextualCivicResponse(userMessage: string, context: ChatContextData): Promise<string> {
    const languageInstruction = this.getLanguageInstruction(userMessage);
    
    const locationInfo = context.location 
      ? `User's current location: Lat ${context.location.coords.latitude.toFixed(4)}, Lng ${context.location.coords.longitude.toFixed(4)}`
      : 'Location not available';
    
    const recentReportsInfo = context.recentReports.length > 0
      ? `Recent reports in the area: ${context.recentReports.join(', ')}`
      : 'No recent reports available';
    
    const conversationContext = context.conversationHistory.length > 0
      ? `Previous conversation context: ${context.conversationHistory.slice(-3).map(msg => `${msg.isUser ? 'User' : 'Assistant'}: ${msg.text}`).join(' | ')}`
      : 'This is the start of the conversation';
    
    const topicContext = context.currentTopic 
      ? `Current topic focus: ${context.currentTopic}`
      : 'General civic assistance';

    const systemPrompt = `You are a contextually-aware AI assistant for CivicVoice, a civic engagement app.
    
    ${languageInstruction}
    
    CONTEXT INFORMATION:
    - ${locationInfo}
    - ${recentReportsInfo}
    - ${conversationContext}
    - ${topicContext}
    
    Your responses should:
    1. Use the location context to provide area-specific advice
    2. Reference recent reports when relevant ("I see there have been similar issues in your area...")
    3. Maintain conversation continuity by referencing previous messages
    4. Provide topic-focused assistance based on the current discussion
    5. Suggest practical next steps based on the user's location and situation
    6. Be concise but comprehensive, showing awareness of the full context
    
    RESPONSE GUIDELINES:
    - If discussing similar issues to recent reports, acknowledge the pattern
    - Use location data to suggest specific local authorities or departments
    - Reference previous conversation points to show continuity
    - Adapt your tone and suggestions based on the ongoing topic
    - Provide actionable, location-aware advice
    - Use natural, conversational language appropriate to the detected language
    
    Current user message: ${userMessage}`;

    return this.generateContent(systemPrompt);
  }

  async generateImageAnalysisWithContext(imagePrompt: string, context: ChatContextData): Promise<string> {
    const languageInstruction = this.getLanguageInstruction(imagePrompt);
    
    const locationInfo = context.location 
      ? `Image taken at: Lat ${context.location.coords.latitude.toFixed(4)}, Lng ${context.location.coords.longitude.toFixed(4)}`
      : 'Location not available';
    
    const contextualPrompt = `${imagePrompt}
    
    ${languageInstruction}
    
    ADDITIONAL CONTEXT:
    - ${locationInfo}
    - Recent reports in area: ${context.recentReports.join(', ')}
    
    Please provide analysis that considers the location and any similar issues reported nearby.`;
    
    return this.generateContent(contextualPrompt);
  }

  async generateStandardizedReport(imagePrompt: string, context: ChatContextData): Promise<string> {
    const languageInstruction = this.getLanguageInstruction(imagePrompt);
    
    const locationInfo = context.location 
      ? `Location: Lat ${context.location.coords.latitude.toFixed(4)}, Lng ${context.location.coords.longitude.toFixed(4)}`
      : 'Location not available';
    
    const standardizedPrompt = `You are an AI assistant that generates standardized civic issue reports. Analyze the provided image and context to create a comprehensive, structured report.

${languageInstruction}

CONTEXT INFORMATION:
- ${locationInfo}
- Recent reports in area: ${context.recentReports.join(', ')}
- Current topic: ${context.currentTopic || 'General civic issue'}

ORIGINAL REQUEST: ${imagePrompt}

Generate a standardized report in this EXACT format:

**ISSUE CLASSIFICATION:**
- Category: [Road Maintenance/Street Lighting/Waste Management/Water Supply/Other]
- Subcategory: [Specific type like Pothole, Broken Light, etc.]
- Severity: [Minor/Moderate/Major/Severe]
- Priority: [Low/Medium/High/Critical]

**LOCATION DETAILS:**
- Coordinates: ${locationInfo}
- Area Description: [Describe the specific location]
- Accessibility: [Easy/Moderate/Difficult access for repair crews]

**ISSUE DESCRIPTION:**
- Primary Issue: [Clear, concise description]
- Affected Area: [Single location/Street/Neighborhood/Ward]
- Duration: [How long the issue has likely existed]
- Safety Risk: [None/Low/Medium/High/Critical]

**IMPACT ASSESSMENT:**
- Public Safety: [Risk level and specific concerns]
- Traffic Impact: [None/Minor/Moderate/Severe]
- Environmental Impact: [None/Minor/Moderate/Severe]
- Estimated People Affected: [Number or range]

**TECHNICAL ANALYSIS:**
- Root Cause: [Likely cause of the issue]
- Urgency Level: [Can wait/Should be addressed soon/Urgent/Emergency]
- Weather Sensitivity: [Will weather make it worse?]
- Equipment Needed: [Basic tools/Heavy machinery/Specialized equipment]

**RECOMMENDED ACTIONS:**
1. [Immediate action if critical safety risk]
2. [Primary repair/resolution method]
3. [Timeline for completion]
4. [Follow-up requirements]

**DEPARTMENT ASSIGNMENT:**
- Primary Department: [Which department should handle this]
- Secondary Department: [If coordination needed]
- Estimated Resolution Time: [Hours/Days/Weeks]

**ADDITIONAL NOTES:**
- Similar Issues: [Any patterns or related problems]
- Prevention Measures: [How to prevent recurrence]
- Community Impact: [How this affects daily life]

Ensure the report is professional, actionable, and provides clear guidance for municipal authorities.`;
    
    return this.generateContent(standardizedPrompt);
  }
}
