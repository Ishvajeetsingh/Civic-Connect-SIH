# Civic Connect

Civic Connect is a multilingual civic engagement and issue-reporting platform developed as a team project for the Smart India Hackathon (SIH).

The platform helps citizens report civic issues, track complaints, interact with communities, and access civic services through mobile and web interfaces.

## Key Features

- Civic issue reporting and tracking
- AI-assisted report classification
- Multilingual support for Indian languages
- User authentication and profile management
- Community interaction
- Location and map-based functionality
- Camera and media support for issue reporting
- Report history and status management
- Offline storage and synchronization
- AI-assisted report processing and routing

## Project Structure

```text
Civic-Connect-SIH/
|-- backend/             Express.js and MongoDB backend API
|-- CivicVoiceMobile/    Main React Native / Expo mobile application
|-- mobile/              Earlier mobile client implementation
|-- src/                 React / Vite web interface
|-- public/              Web assets
|-- scripts/             Development and testing utilities
`-- tests/               Integration tests
```

## Tech Stack

### Mobile

- React Native
- Expo
- TypeScript
- React Navigation
- i18next

### Web

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- Socket.IO

### Integrations

- Google Gemini
- Cloudinary
- Firebase
- Redis

## Multilingual Support

The mobile application contains localization resources for English, Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu, and Assamese.

## Local Development

### Web Application

```bash
npm install
npm run dev
```

### Backend

```bash
cd backend
npm install
npm start
```

### Mobile Application

```bash
cd CivicVoiceMobile
npm install
npx expo start
```

## Hackathon

Developed as a team project for the Smart India Hackathon (SIH).