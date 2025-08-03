# Email Agent - Full Stack Email Integration

A full-stack email agent that reads emails from both Gmail and Microsoft Outlook using push notifications. Built with Vue 3 (Composition API) frontend and Node.js/TypeScript backend.

## 🚀 Features

- **Multi-Provider Support**: Connect both Gmail and Outlook accounts
- **Real-time Notifications**: Push notifications for new emails
- **Unified Inbox**: View emails from multiple providers in one interface
- **Modern UI**: Beautiful, responsive interface built with Vue 3 and Tailwind CSS
- **Secure Authentication**: OAuth2 flow for both Gmail and Microsoft
- **Email Management**: Mark as read, sync, and view email statistics
- **TypeScript**: Full type safety across frontend and backend

## 🏗️ Architecture

### Backend (Node.js + TypeScript)
- **Express.js** - Web framework
- **MongoDB** - Database with Mongoose ODM
- **Gmail API** - Google OAuth2 and Gmail API integration
- **Microsoft Graph API** - Microsoft OAuth2 and Graph API integration
- **JWT** - Authentication tokens
- **Webhooks** - Real-time email notifications

### Frontend (Vue 3 + TypeScript)
- **Vue 3** - Composition API
- **Vue Router** - Client-side routing
- **Pinia** - State management
- **Tailwind CSS** - Utility-first CSS framework
- **Axios** - HTTP client
- **TypeScript** - Type safety

## 📁 Project Structure

```
Email Inbox Integration with AI/
├── backend/
│   ├── src/
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   └── Email.ts
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── api.ts
│   │   │   └── webhook.ts
│   │   ├── services/
│   │   │   ├── GmailService.ts
│   │   │   └── OutlookService.ts
│   │   ├── utils/
│   │   │   └── auth.ts
│   │   └── index.ts
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── views/
│   │   │   ├── LoginView.vue
│   │   │   ├── DashboardView.vue
│   │   │   ├── AuthSuccessView.vue
│   │   │   └── AuthErrorView.vue
│   │   ├── store/
│   │   │   ├── auth.ts
│   │   │   └── emails.ts
│   │   ├── router/
│   │   │   └── index.ts
│   │   ├── App.vue
│   │   ├── main.ts
│   │   └── index.css
│   ├── package.json
│   └── .env.example
└── README.md
```

## 🛠️ Setup Instructions

### Prerequisites

- Node.js 18+ and npm
- MongoDB (local or cloud)
- Google Cloud Console account (for Gmail API)
- Microsoft Azure account (for Microsoft Graph API)

### Backend Setup

1. **Navigate to backend directory**:
   ```bash
   cd backend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   # Server Configuration
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   BACKEND_URL=http://localhost:5000

   # Database
   MONGODB_URI=mongodb://localhost:27017/email-agent

   # JWT Secret
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production

   # Google OAuth Configuration
   GOOGLE_CLIENT_ID=your-google-client-id
   GOOGLE_CLIENT_SECRET=your-google-client-secret
   GOOGLE_REDIRECT_URI=http://localhost:5000/auth/google/callback
   GOOGLE_PUBSUB_TOPIC=projects/your-project/topics/gmail-notifications

   # Microsoft OAuth Configuration
   MICROSOFT_CLIENT_ID=your-microsoft-client-id
   MICROSOFT_CLIENT_SECRET=your-microsoft-client-secret
   MICROSOFT_TENANT_ID=common
   MICROSOFT_REDIRECT_URI=http://localhost:5000/auth/microsoft/callback
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

### Frontend Setup

1. **Navigate to frontend directory**:
   ```bash
   cd frontend
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env`:
   ```env
   VITE_API_URL=http://localhost:5000
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

## 🔧 API Configuration

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable Gmail API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost:5000/auth/google/callback`
6. Copy Client ID and Client Secret to your `.env` file

### Microsoft OAuth Setup

1. Go to [Azure Portal](https://portal.azure.com/)
2. Register a new application
3. Add redirect URI: `http://localhost:5000/auth/microsoft/callback`
4. Grant appropriate permissions (Mail.Read, User.Read)
5. Copy Application (client) ID and create a client secret
6. Add to your `.env` file

## 🚀 Usage

1. **Start both servers**:
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev
   
   # Terminal 2 - Frontend
   cd frontend && npm run dev
   ```

2. **Access the application**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000

3. **Connect your email**:
   - Click "Sign in with Gmail" or "Sign in with Outlook"
   - Complete the OAuth flow
   - View your emails in the dashboard

## 📊 API Endpoints

### Authentication
- `GET /auth/google` - Redirect to Google OAuth
- `GET /auth/google/callback` - Google OAuth callback
- `GET /auth/microsoft` - Redirect to Microsoft OAuth
- `GET /auth/microsoft/callback` - Microsoft OAuth callback
- `POST /auth/logout` - Logout user
- `GET /auth/me` - Get current user info

### Emails
- `GET /api/emails` - Get user emails (paginated)
- `GET /api/emails/:id` - Get specific email
- `POST /api/emails/sync` - Manually sync emails
- `PUT /api/emails/:id/read` - Mark email as read
- `GET /api/stats` - Get email statistics
- `GET /api/user` - Get user information

### Webhooks
- `POST /webhook/gmail` - Gmail push notifications
- `POST /webhook/outlook` - Microsoft Graph webhooks
- `GET /webhook/outlook` - Microsoft webhook validation

## 🔒 Security Features

- **JWT Authentication**: Secure token-based authentication
- **CORS Protection**: Configured for production and development
- **Rate Limiting**: API rate limiting to prevent abuse
- **Input Validation**: Request validation and sanitization
- **Secure Headers**: Helmet.js for security headers
- **Environment Variables**: Sensitive data stored in environment variables

## 🧪 Development

### Backend Development
```bash
cd backend
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
```

### Frontend Development
```bash
cd frontend
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
```

## 🚀 Deployment

### Backend Deployment
1. Set `NODE_ENV=production`
2. Configure production MongoDB URI
3. Set secure JWT and session secrets
4. Configure production OAuth redirect URIs
5. Set up webhook endpoints for production

### Frontend Deployment
1. Update `VITE_API_URL` to production backend URL
2. Build the application: `npm run build`
3. Deploy the `dist` folder to your hosting service

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📝 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Check the documentation
- Open an issue on GitHub
- Contact the development team

## 🔮 Future Enhancements

- [ ] Email composition and sending
- [ ] Advanced email filtering and search
- [ ] Email templates and signatures
- [ ] Calendar integration
- [ ] Contact management
- [ ] Email analytics and insights
- [ ] Mobile app support
- [ ] Multi-language support
- [ ] Advanced AI features for email categorization
- [ ] Email backup and export functionality 