# AI-Powered Customer Support Automation Platform - Backend

Enterprise-grade backend API for AI-powered customer support automation with RAG, sentiment analysis, and intelligent ticket routing.

## 🏗️ Architecture

```
┌─────────────────┐         ┌──────────────────┐         ┌─────────────────┐
│  Angular 19     │────────▶│  Express API     │────────▶│  PostgreSQL     │
│  Frontend       │         │  (TypeScript)    │         │  Database       │
└─────────────────┘         └──────────────────┘         └─────────────────┘
                                     │
                    ┌────────────────┼────────────────┐
                    │                │                │
            ┌───────▼────────┐  ┌───▼────┐  ┌────────▼────────┐
            │  LangChain     │  │ Redis  │  │  Pinecone       │
            │  + OpenAI      │  │ Cache  │  │  Vector DB      │
            └────────────────┘  └────────┘  └─────────────────┘
```

## 🚀 Features

- **AI-Powered Chat**: RAG-based chatbot using LangChain and OpenAI
- **Auto-Classification**: Automatic ticket categorization using LLMs
- **Sentiment Analysis**: Real-time sentiment detection
- **Smart Escalation**: Intelligent routing to human agents
- **Analytics Dashboard**: Comprehensive metrics and reporting
- **Real-time Communication**: WebSocket support for live chat
- **Enterprise Security**: JWT auth, rate limiting, CORS, helmet
- **Monitoring**: Winston logging with CloudWatch integration
- **Scalable**: Redis caching, connection pooling, horizontal scaling

## 📋 Prerequisites

- Node.js >= 18.0.0
- PostgreSQL >= 15
- Redis >= 7
- npm >= 9.0.0

## 🛠️ Installation

### 1. Clone and Install Dependencies

```bash
cd backend
npm install
```

### 2. Environment Configuration

```bash
cp .env.example .env
```

Edit `.env` with your configuration:

```env
# Required
NODE_ENV=development
PORT=3000
DB_PASSWORD=your_secure_password
JWT_SECRET=your_super_secret_key

# AI Services (Optional for development)
OPENAI_API_KEY=sk-your-key
PINECONE_API_KEY=your-key
```

### 3. Database Setup

Using Docker Compose (Recommended):

```bash
docker-compose up -d postgres redis
```

Or install PostgreSQL and Redis locally.

### 4. Run Migrations

```bash
npm run db:migrate
```

### 5. Seed Database (Optional)

```bash
npm run db:seed
```

## 🏃 Running the Application

### Development Mode

```bash
npm run dev
```

Server will start at `http://localhost:3000`

### Production Mode

```bash
npm run build
npm start
```

### Using Docker

```bash
# Build and run all services
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

## 📚 API Documentation

### Base URL

```
http://localhost:3000/api/v1
```

### Health Check

```bash
GET /health
```

### Authentication Endpoints

```bash
POST /api/v1/auth/register
POST /api/v1/auth/login
POST /api/v1/auth/refresh
POST /api/v1/auth/logout
```

### Ticket Endpoints

```bash
GET    /api/v1/tickets
POST   /api/v1/tickets
GET    /api/v1/tickets/:id
PATCH  /api/v1/tickets/:id
DELETE /api/v1/tickets/:id
```

### Chat Endpoints

```bash
POST /api/v1/chat/message
POST /api/v1/chat/escalate
```

### Analytics Endpoints

```bash
GET /api/v1/analytics/dashboard
GET /api/v1/analytics/reports
```

## 🧪 Testing

### Run All Tests

```bash
npm test
```

### Run Tests with Coverage

```bash
npm run test:coverage
```

### Run E2E Tests

```bash
npm run test:e2e
```

### Watch Mode

```bash
npm run test:watch
```

## 🔍 Code Quality

### Linting

```bash
npm run lint
npm run lint:fix
```

### Type Checking

```bash
npm run typecheck
```

### Formatting

```bash
npm run format
```

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/              # Configuration files
│   │   ├── index.ts         # Main config
│   │   ├── database.ts      # Database config
│   │   └── redis.ts         # Redis config
│   ├── controllers/         # Request handlers
│   ├── services/            # Business logic
│   │   ├── ai/              # AI services (RAG, LLM)
│   │   ├── tickets/         # Ticket management
│   │   └── analytics/       # Analytics
│   ├── models/              # Database models
│   ├── middleware/          # Express middleware
│   ├── routes/              # API routes
│   ├── types/               # TypeScript types
│   ├── utils/               # Utilities
│   ├── app.ts               # Express app setup
│   └── index.ts             # Entry point
├── tests/                   # Test files
├── logs/                    # Log files
├── Dockerfile               # Docker configuration
├── docker-compose.yml       # Docker Compose
└── package.json
```

## 🔐 Security

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: API abuse prevention
- **JWT**: Secure authentication
- **Input Validation**: Joi schema validation
- **SQL Injection**: Sequelize ORM protection
- **XSS Protection**: Input sanitization

## 📊 Monitoring

### Logs Location

```
logs/
├── combined.log    # All logs
├── error.log       # Error logs only
├── exceptions.log  # Uncaught exceptions
└── rejections.log  # Unhandled rejections
```

### CloudWatch Integration

Set environment variables:

```env
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_CLOUDWATCH_LOG_GROUP=/aws/ecs/support-backend
```

## 🚢 Deployment

### AWS ECS Deployment

1. Build Docker image
2. Push to ECR
3. Update ECS task definition
4. Deploy to ECS cluster

```bash
# Build
docker build -t ai-support-backend .

# Tag
docker tag ai-support-backend:latest <ecr-repo>:latest

# Push
docker push <ecr-repo>:latest
```

### Environment Variables

Ensure all production environment variables are set in:
- AWS Secrets Manager
- ECS Task Definition
- Environment configuration

## 🤝 Contributing

1. Create feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open Pull Request

## 📝 License

MIT License - see LICENSE file for details

## 👥 Team

AI Support Platform Team

## 📞 Support

For issues and questions, please open a GitHub issue.

