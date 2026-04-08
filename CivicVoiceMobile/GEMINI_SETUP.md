# Gemini API Chatbot Integration

This guide explains how to set up the Gemini API chatbot in your CivicVoice mobile app.

## Setup Instructions

### 1. Get Your Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click "Create API Key"
4. Copy your API key

### 2. Configure the API Key

1. Open `src/config/environment.ts`
2. Replace `'YOUR_GEMINI_API_KEY_HERE'` with your actual API key:

```typescript
export const ENV = {
  GEMINI_API_KEY: 'your-actual-api-key-here',
};
```

### 3. Install Dependencies

Run the following command in your project directory:

```bash
npm install
```

This will install the `axios` dependency needed for API calls.

### 4. Test the Integration

1. Start your Expo development server:
   ```bash
   npm start
   ```

2. Open the app on your device or emulator
3. Navigate to the Chat screen
4. Send a message to test the chatbot

## Features

- **Real-time AI responses**: Uses Google's Gemini 2.0 Flash model
- **Civic-focused conversations**: Optimized for civic engagement and issue reporting
- **Error handling**: Graceful error messages for API issues
- **Loading states**: Visual feedback during API calls
- **Voice integration**: Works with existing voice recording features

## API Usage

The chatbot is specifically configured for civic engagement:
- Helps users report civic issues
- Provides guidance on local governance
- Suggests next steps for community problems
- Encourages civic participation

## Troubleshooting

### "API Key Required" Alert
- Make sure you've replaced the placeholder API key in `environment.ts`
- Ensure your API key is valid and active

### "Invalid API key" Error
- Double-check your API key is correct
- Verify the API key has the necessary permissions

### "API rate limit exceeded" Error
- Wait a few moments before trying again
- Consider upgrading your API plan if needed

## Security Notes

- Never commit your actual API key to version control
- Consider using environment variables for production builds
- The API key is currently stored in the client app - for production, consider using a backend proxy

## API Reference

The integration uses the Gemini 2.0 Flash model with the following endpoint:
```
POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent
```

For more details, see the [Gemini API documentation](https://ai.google.dev/docs).
