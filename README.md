# 🤖 AI-Powered Customer Support Automation Platform

Enterprise-grade customer support platform with AI-powered automation, real-time chat, and comprehensive analytics.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green)](https://nodejs.org/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## 🌟 Features

### 🤖 AI-Powered Automation
- **RAG (Retrieval-Augmented Generation)** using LangChain + OpenAI GPT-4
- **Pinecone Vector Database** for semantic search
- **Auto-Classification** of tickets by category
- **Sentiment Analysis** for customer messages
- **Intelligent Escalation** to human agents when needed
- **Confidence Scoring** for AI responses

### 🎫 Ticket Management
- Create, update, and track support tickets
- Automatic priority assignment based on urgency
- Tag extraction and categorization
- Multi-status workflow (open, in-progress, resolved, closed)
- Customer satisfaction scoring (CSAT)
- Full ticket history and audit trail

### 💬 Real-Time Chat
- **WebSocket (Socket.io)** for instant communication
- Live typing indicators
- User presence tracking (online/offline)
- Real-time AI responses
- Message read receipts
- Agent availability status

### 📊 Analytics & Reporting
- Dashboard with key metrics
- Ticket trends over time
- Agent performance tracking
- AI effectiveness metrics
- Customer satisfaction analysis (NPS)
- Custom report generation

### 🔐 Security
- JWT-based authentication
- Role-Based Access Control (RBAC)
- Password encryption with bcrypt
- Rate limiting (DDoS protection)
- Input validation and sanitization
- Secure secrets management

### 🚀 Performance
- Redis caching for speed
- Database query optimization
- Connection pooling
- Horizontal scaling ready
- CDN support for frontend
- Docker containerization

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          Frontend (Angular 19)                   │
│                     (Real-time UI with WebSocket)                │
└────────────────────────────┬────────────────────────────────────┘
                             │
                    ┌────────▼────────┐
                    │   API Gateway    │
                    │   Load Balancer  │
                    └────────┬────────┘
                             │
          ┌──────────────────┼──────────────────┐
          │                  │                  │
┌─────────▼────────┐  ┌──────▼───────┐  ┌──────▼───────┐
│  Express Backend  │  │  WebSocket   │  │  Auth Service│
│  (TypeScript)     │  │  Server      │  │  (JWT)       │
└─────────┬────────┘  └──────┬───────┘  └──────────────┘
          │                  │
    ┌─────┼──────────────────┘
    │     │
┌───▼─────▼───┐     ┌────────────┐     ┌──────────────┐
│  PostgreSQL │◄────┤   Redis    │     │  Pinecone    │
│  (RDS)      │     │  (Cache)   │     │  (Vectors)   │
└─────────────┘     └────────────┘     └──────┬───────┘
                                               │
                                        ┌──────▼───────┐
                                        │   OpenAI     │
                                        │   GPT-4      │
                                        └──────────────┘
```

## 📋 Tech Stack

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Language:** TypeScript 5.3
- **Database:** PostgreSQL 15
- **ORM:** Sequelize TypeScript
- **Cache:** Redis 7
- **WebSocket:** Socket.io 4
- **AI/ML:**
  - LangChain
  - OpenAI GPT-4 Turbo
  - Pinecone Vector Database
  - Text Embeddings (ada-002)

### DevOps
- **Containerization:** Docker
- **Orchestration:** Docker Compose / AWS ECS
- **CI/CD:** GitHub Actions
- **Cloud:** AWS (RDS, ElastiCache, ECS, ECR, S3, CloudFront)
- **Monitoring:** Winston + CloudWatch
- **Testing:** Jest

### Frontend (Planned)
- **Framework:** Angular 19
- **UI Library:** Angular Material
- **State Management:** NgRx
- **Real-time:** Socket.io Client
- **Charts:** Chart.js

## 🚀 Quick Start

### Prerequisites
- Node.js >= 18.0.0
- PostgreSQL >= 15
- Redis >= 7
- Docker (optional but recommended)

### Installation

#### Option 1: Docker Compose (Recommended)
```bash
# Clone repository
git clone https://github.com/yourusername/ai-support-platform.git
cd ai-support-platform/backend

# Copy environment file
cp .env.example .env

# Edit .env with your API keys (OpenAI, Pinecone)
nano .env

# Start all services
docker-compose up -d

# Run migrations
npm run db:migrate

# Seed database
npm run db:seed

# Access at http://localhost:3000
```

#### Option 2: Manual Setup
```bash
# Install dependencies
cd backend
npm install

# Setup environment
cp .env.example .env
# Edit .env with your configuration

# Start PostgreSQL and Redis
# (Install and start manually or use Docker)

# Run migrations
npm run db:migrate

# Seed database
npm run db:seed

# Start development server
npm run dev
```

### Testing the API

```bash
# Health check
curl http://localhost:3000/health

# Register user
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "Password123!",
    "firstName": "John",
    "lastName": "Doe"
  }'

# Create ticket
curl -X POST http://localhost:3000/api/v1/tickets \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "subject": "Need help with password reset",
    "description": "I cannot reset my password"
  }'
```

## 📚 Documentation

- **[API Documentation](backend/API.md)** - Complete REST API reference
- **[WebSocket Guide](backend/WEBSOCKET.md)** - Real-time communication
- **[AWS Deployment](infrastructure/AWS.md)** - Production deployment guide
- **[Backend README](backend/README.md)** - Backend setup details

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run in watch mode
npm run test:watch

# Run E2E tests
npm run test:e2e
```

## 🎯 Key Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/refresh` - Refresh token
- `GET /api/v1/auth/me` - Get current user

### Tickets
- `POST /api/v1/tickets` - Create ticket (auto-classified)
- `GET /api/v1/tickets` - List tickets
- `GET /api/v1/tickets/:id` - Get ticket details
- `POST /api/v1/tickets/:id/messages` - Add message
- `POST /api/v1/tickets/:id/ai-response` - Get AI help

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard metrics
- `GET /api/v1/analytics/trends` - Ticket trends
- `GET /api/v1/analytics/agents` - Agent performance
- `GET /api/v1/analytics/ai-performance` - AI metrics

### Chat
- `POST /api/v1/chat/messages` - Send message
- `GET /api/v1/chat/online-users` - Online users

## 🌊 GitFlow Process

This project follows GitFlow methodology:
```
main (production)
  └── dev (integration)
       ├── feature/backend-project-setup ✅
       ├── feature/database-models-migrations ✅
       ├── feature/authentication-authorization ✅
       ├── feature/ai-services-rag ✅
       ├── feature/ticket-management-system ✅
       ├── feature/realtime-chat-websocket ✅
       └── feature/analytics-reporting ✅
```

All features are developed in separate branches and merged via pull requests.

## 📊 Project Stats

- **~15,000+ lines of code**
- **85+ files created**
- **40+ API endpoints**
- **7 major features** implemented
- **5 database models** with relationships
- **3 AI services** (RAG, Sentiment, Classification)
- **10+ WebSocket events**
- **6 analytics dashboards**

## 🔑 Environment Variables

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ai_support_platform
DB_USER=postgres
DB_PASSWORD=your_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your_super_secret_key
JWT_EXPIRES_IN=7d

# OpenAI
OPENAI_API_KEY=sk-your-openai-key
OPENAI_MODEL=gpt-4-turbo-preview

# Pinecone
PINECONE_API_KEY=your-pinecone-key
PINECONE_INDEX_NAME=support-knowledge-base

# AWS (Production)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
```

## 🐳 Docker

```bash
# Build image
docker build -t ai-support-backend backend/

# Run container
docker run -p 3000:3000 --env-file backend/.env ai-support-backend

# Docker Compose (full stack)
docker-compose up -d

# View logs
docker-compose logs -f backend

# Stop services
docker-compose down
```

## 🚀 Deployment

### AWS ECS (Production)
See [AWS Deployment Guide](infrastructure/AWS.md) for complete instructions.

### Quick Deploy
```bash
# Build and push to ECR
./deploy.sh production

# Or manually
docker build -t ai-support-backend backend/
docker tag ai-support-backend:latest <ecr-repo>:latest
docker push <ecr-repo>:latest

# Update ECS service
aws ecs update-service \
  --cluster ai-support-cluster \
  --service ai-support-backend-service \
  --force-new-deployment
```

## 🎓 Learning Resources

This project demonstrates:
- **Microservices Architecture**
- **AI/ML Integration** (RAG, LLMs)
- **Real-time Communication** (WebSocket)
- **Enterprise Security** (JWT, RBAC)
- **Database Design** (Normalization, Indexing)
- **API Design** (REST best practices)
- **DevOps** (Docker, CI/CD, AWS)
- **Clean Code** (TypeScript, SOLID principles)
- **Testing** (Unit, Integration, E2E)

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

## 📝 License

This project is licensed under the MIT License - see [LICENSE](LICENSE) file.

## 👨‍💻 Author

**Your Name**
- GitHub: [@yourusername](https://github.com/yourusername)
- LinkedIn: [Your LinkedIn](https://linkedin.com/in/yourprofile)
- Email: your.email@example.com

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Pinecone for vector database
- LangChain for LLM orchestration
- Socket.io for real-time capabilities
- The open-source community

## 📞 Support

For questions or issues:
- Create an issue on GitHub
- Email: support@your-domain.com
- Documentation: See `/docs` folder

---

**Built with ❤️ to impress CTOs and Recruiters**

*Enterprise-grade • Production-ready • Scalable • Secure*

