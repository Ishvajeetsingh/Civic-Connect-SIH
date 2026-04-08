# CivicVoice Backend

A comprehensive Node.js backend for the CivicVoice mobile application, providing AI-powered civic engagement features, real-time chat, and report management.

## Features

- 🤖 **AI Integration**: Google Gemini API for intelligent civic report analysis
- 🔐 **Authentication**: JWT-based auth with role-based access control
- 💬 **Real-time Chat**: Socket.io integration with AI responses
- 📊 **Report Management**: Geospatial civic reports with status tracking
- 🖼️ **Image Processing**: Sharp-based image optimization with Cloudinary storage
- 🏘️ **Community Features**: Location-based discussions and moderation
- 📧 **Email Notifications**: HTML email templates for user engagement
- 🛡️ **Security**: Rate limiting, input sanitization, and comprehensive logging
- 📱 **Mobile Ready**: CORS configured for React Native/Expo apps

## Tech Stack

- **Runtime**: Node.js with Express.js
- **Database**: MongoDB with Mongoose ODM
- **Cache/Sessions**: Redis
- **Authentication**: JWT tokens
- **AI**: Google Gemini API
- **Image Storage**: Cloudinary (with local fallback)
- **Real-time**: Socket.io
- **Email**: Nodemailer
- **Logging**: Winston
- **Image Processing**: Sharp

## Quick Start

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (v4.4 or higher)
- Redis (v6 or higher)
- Google Gemini API key
- Cloudinary account (optional)

### Installation

1. **Clone and install dependencies**:
```bash
cd backend
npm install
```

2. **Environment Setup**:
```bash
cp .env.example .env
```

3. **Configure environment variables** in `.env`:
```bash
# Required
MONGO_URI=mongodb://localhost:27017/civicvoice
JWT_SECRET=your_super_secret_jwt_key_here_make_it_long_and_random
GEMINI_API_KEY=your_gemini_api_key_here

# Email (for notifications)
SMTP_EMAIL=your_email@gmail.com
SMTP_PASSWORD=your_app_password

# Optional (for image storage)
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

4. **Start services**:
```bash
# Start MongoDB (if not running)
mongod

# Start Redis (if not running)
redis-server

# Start the backend
npm start
```

The server will start on `http://localhost:5000`

## API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| GET | `/api/auth/me` | Get current user |
| PUT | `/api/auth/profile` | Update user profile |
| POST | `/api/auth/forgot-password` | Request password reset |
| PUT | `/api/auth/reset-password/:token` | Reset password |
| GET | `/api/auth/verify-email/:token` | Verify email |
| POST | `/api/auth/logout` | User logout |

### Report Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/reports` | Create new report |
| GET | `/api/reports` | Get reports with filters |
| GET | `/api/reports/:id` | Get specific report |
| PUT | `/api/reports/:id` | Update report |
| DELETE | `/api/reports/:id` | Delete report |
| POST | `/api/reports/:id/comments` | Add comment |
| POST | `/api/reports/:id/vote` | Vote on report |
| GET | `/api/reports/nearby` | Get nearby reports |
| GET | `/api/reports/user/:userId` | Get user's reports |

### Chat Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat/send` | Send message |
| GET | `/api/chat/conversations` | Get user conversations |
| GET | `/api/chat/conversations/:id` | Get conversation messages |
| PUT | `/api/chat/messages/:id` | Edit message |
| DELETE | `/api/chat/messages/:id` | Delete message |
| POST | `/api/chat/messages/:id/react` | React to message |

### Health Check

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server health status |

## Database Models

### User Model
- Authentication (email, password, phone)
- Profile information (name, location, avatar)
- Security features (account lockout, login attempts)
- Statistics and reputation system

### Report Model
- Civic issue details (title, description, category)
- Geospatial location with indexing
- Status tracking and timeline
- Comments, votes, and AI analysis

### Message Model
- Chat messages with AI context
- Reactions and read receipts
- Threading and conversation management
- Attachment support

### Community Model
- Location-based community groups
- Members, moderators, and permissions
- Posts with voting and comments
- Community rules and settings

## Socket.io Events

### Client to Server
- `join_user_room` - Join personal notification room
- `join_conversation` - Join chat conversation
- `leave_conversation` - Leave chat conversation
- `typing_start` - Start typing indicator
- `typing_stop` - Stop typing indicator
- `message_reaction` - React to message

### Server to Client
- `new_message` - New message received
- `message_updated` - Message edited
- `message_deleted` - Message deleted
- `user_typing` - User is typing
- `user_stopped_typing` - User stopped typing
- `reaction_update` - Message reaction updated

## Security Features

- **Rate Limiting**: Global and endpoint-specific limits
- **Input Sanitization**: XSS and NoSQL injection protection
- **Authentication**: JWT tokens with expiration
- **Account Security**: Login attempt tracking and lockout
- **CORS**: Configured for mobile app origins
- **Helmet**: Security headers
- **Logging**: Comprehensive security event logging

## Deployment

### Environment Variables for Production

```bash
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb://your-production-db/civicvoice
REDIS_URL=redis://your-production-redis:6379
JWT_SECRET=your-super-secure-production-jwt-secret
GEMINI_API_KEY=your-production-gemini-key
CLIENT_URL=https://your-app-domain.com
```

### Docker Deployment

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["npm", "start"]
```

### PM2 Process Manager

```bash
npm install -g pm2
pm2 start server.js --name "civicvoice-backend"
pm2 startup
pm2 save
```

## Development

### Scripts

```bash
npm start          # Start production server
npm run dev        # Start development server with nodemon
npm test           # Run tests
npm run lint       # Run ESLint
npm run format     # Format code with Prettier
```

### Project Structure

```
backend/
├── src/
│   ├── config/          # Database and Redis configuration
│   ├── middleware/      # Authentication, error handling, logging
│   ├── models/          # MongoDB models
│   ├── routes/          # API route handlers
│   ├── services/        # Business logic (AI, upload, etc.)
│   └── utils/           # Utilities (logger, email, etc.)
├── uploads/             # Local file storage
├── logs/               # Application logs
├── server.js           # Main server file
├── package.json        # Dependencies and scripts
└── .env.example        # Environment variables template
```

## Monitoring and Logging

- **Winston Logger**: Structured logging with multiple transports
- **Health Checks**: `/health` endpoint for monitoring
- **Performance Logging**: API response times and database operations
- **Security Logging**: Failed login attempts and suspicious activity
- **Error Tracking**: Comprehensive error logging and handling

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Run linting and tests
6. Submit a pull request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please contact the development team or create an issue in the repository.
