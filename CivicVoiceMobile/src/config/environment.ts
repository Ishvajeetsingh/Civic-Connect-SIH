// Environment configuration for API keys and settings
export const ENV = {
  // Replace 'YOUR_GEMINI_API_KEY_HERE' with your actual Gemini API key
  GEMINI_API_KEY: 'AIzaSyA-vzjzh3VFnVJiimwrk8bmf1wnzSRenc4',
  
  // You can also use environment variables if you set them up in your build process
  // GEMINI_API_KEY: process.env.EXPO_PUBLIC_GEMINI_API_KEY || 'YOUR_GEMINI_API_KEY_HERE',
};

// Validation function to check if API key is configured
export const validateApiKey = (): boolean => {
  return ENV.GEMINI_API_KEY !== 'YOUR_GEMINI_API_KEY_HERE' && ENV.GEMINI_API_KEY.length > 0;
};
