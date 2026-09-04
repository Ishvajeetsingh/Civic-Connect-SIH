# CivicVoice Mobile - React Native App

A React Native mobile application for the CivicVoice platform, enabling citizens to report civic issues using AI assistance with multilingual support.

## Features

- 🤖 **AI Chat Assistant** - Interactive chat interface for issue reporting
- 🎤 **Voice Recording** - Report issues using voice messages
- 🌍 **12+ Languages** - Full support for Indian regional languages
- 📱 **Mobile-First Design** - Optimized for mobile devices
- 📍 **Location Services** - Automatic location detection for reports
- 📷 **Camera Integration** - Attach photos to issue reports
- 🔔 **Push Notifications** - Get updates on your reports
- 📊 **Report Tracking** - Monitor the status of your submissions

## Supported Languages

- English
- हिन्दी (Hindi)
- বাংলা (Bengali)
- తెలుగు (Telugu)
- मराठी (Marathi)
- தமிழ் (Tamil)
- ગુજરાતી (Gujarati)
- ಕನ್ನಡ (Kannada)
- മലയാളം (Malayalam)
- ଓଡ଼ିଆ (Odia)
- ਪੰਜਾਬੀ (Punjabi)
- অসমীয়া (Assamese)

## Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Expo CLI
- Android Studio (for Android development)
- Xcode (for iOS development, macOS only)

## Installation

1. **Clone the repository**
   ```bash
   cd mobile
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Install Expo CLI globally** (if not already installed)
   ```bash
   npm install -g @expo/cli
   ```

## Running the App

### Development Mode

1. **Start the Expo development server**
   ```bash
   npm start
   ```

2. **Run on specific platforms**
   ```bash
   # Android
   npm run android
   
   # iOS
   npm run ios
   
   # Web
   npm run web
   ```

### Using Expo Go App

1. Install Expo Go on your mobile device from:
   - [Android Play Store](https://play.google.com/store/apps/details?id=host.exp.exponent)
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)

2. Scan the QR code displayed in the terminal or browser

## Project Structure

```
mobile/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── Header.tsx
│   │   └── LanguageSelector.tsx
│   ├── screens/            # Screen components
│   │   ├── HomeScreen.tsx
│   │   ├── ChatScreen.tsx
│   │   ├── ReportsScreen.tsx
│   │   └── ProfileScreen.tsx
│   ├── navigation/         # Navigation configuration
│   │   └── AppNavigator.tsx
│   ├── i18n/              # Internationalization
│   │   ├── index.ts
│   │   └── locales/       # Translation files
│   └── utils/             # Utility functions
│       └── theme.ts
├── App.tsx                # Main app component
├── app.json              # Expo configuration
├── package.json          # Dependencies
└── README.md            # This file
```

## Key Technologies

- **React Native** - Cross-platform mobile development
- **Expo** - Development platform and tools
- **React Navigation** - Navigation library
- **React Native Paper** - Material Design components
- **i18next** - Internationalization framework
- **Expo AV** - Audio recording capabilities
- **Expo Camera** - Camera functionality
- **Expo Location** - GPS location services
- **Expo Speech** - Text-to-speech functionality

## Features Implementation

### Language Translation
The app uses i18next for internationalization with:
- Automatic language detection based on device locale
- Manual language switching via LanguageSelector component
- Fallback to Hindi if device language is not supported
- Complete translation coverage for all UI elements

### Voice Recording
Voice functionality includes:
- Real-time audio recording using Expo AV
- Visual feedback during recording
- Simulated speech-to-text conversion
- Voice message indicators in chat

### AI Chat Interface
Interactive chat features:
- Real-time messaging interface
- Simulated AI responses
- Message timestamps
- User and AI message differentiation
- Multilingual chat support

### Report Management
Report tracking capabilities:
- View all submitted reports
- Status tracking (Pending, In Progress, Resolved)
- Priority levels and categories
- Location and timestamp information

## Permissions

The app requires the following permissions:
- **Camera** - For capturing photos of issues
- **Microphone** - For voice recording functionality
- **Location** - For accurate issue location reporting

## Building for Production

### Android APK
```bash
expo build:android
```

### iOS IPA
```bash
expo build:ios
```

### App Store Deployment
```bash
expo submit:android
expo submit:ios
```

## Environment Variables

Create a `.env` file in the root directory:
```
API_BASE_URL=https://your-api-endpoint.com
GOOGLE_MAPS_API_KEY=your_google_maps_key
FIREBASE_CONFIG=your_firebase_config
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions:
- Email: support@civicvoice.com
- GitHub Issues: [Create an issue](https://github.com/your-repo/issues)

## Changelog

### v1.0.0
- Initial release
- Multi-language support for 12+ Indian languages
- AI chat interface
- Voice recording functionality
- Report management system
- Material Design UI components
