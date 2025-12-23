# API Documentation

Complete API reference for the AI-Powered Customer Support Automation Platform.

**Base URL:** `http://localhost:3000/api/v1`

**Authentication:** Bearer JWT Token in `Authorization` header

---

## 📋 Table of Contents

1. [Authentication](#authentication)
2. [Tickets](#tickets)
3. [Chat & Messaging](#chat--messaging)
4. [Analytics](#analytics)
5. [WebSocket Events](#websocket-events)
6. [Error Responses](#error-responses)

---

## 🔐 Authentication

### Register User
```http
POST /auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!",
  "firstName": "John",
  "lastName": "Doe",
  "role": "customer" // Optional: customer, agent, admin
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": { "id": "uuid", "email": "...", "role": "customer" },
    "accessToken": "jwt-token",
    "refreshToken": "refresh-token"
  }
}
```

### Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "Password123!"
}
```

### Refresh Token
```http
POST /auth/refresh
Content-Type: application/json

{
  "refreshToken": "your-refresh-token"
}
```

### Get Current User
```http
GET /auth/me
Authorization: Bearer {token}
```

### Logout
```http
POST /auth/logout
Authorization: Bearer {token}
```

### Change Password
```http
POST /auth/change-password
Authorization: Bearer {token}

{
  "currentPassword": "OldPass123!",
  "newPassword": "NewPass123!"
}
```

---

## 🎫 Tickets

### Create Ticket
```http
POST /tickets
Authorization: Bearer {token}

{
  "subject": "Unable to reset password",
  "description": "I tried to reset my password but didn't receive the email",
  "priority": "medium", // Optional: low, medium, high, urgent
  "category": "account" // Optional: auto-classified if not provided
}
```

**AI Auto-Classification:**
- Automatically detects category
- Analyzes sentiment
- Suggests priority based on urgency

### Get Ticket
```http
GET /tickets/{ticketId}
Authorization: Bearer {token}
```

**Response includes:**
- Ticket details
- All messages
- User information
- Assigned agent (if any)

### List Tickets
```http
GET /tickets?page=1&limit=20&status=open&priority=high
Authorization: Bearer {token}
```

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)
- `status`: Filter by status
- `priority`: Filter by priority
- `category`: Filter by category
- `assignedToMe`: true/false (agents only)

### Update Ticket Status
```http
PATCH /tickets/{ticketId}/status
Authorization: Bearer {token}

{
  "status": "in_progress" // open, in_progress, resolved, closed
}
```

### Assign Ticket to Agent
```http
POST /tickets/{ticketId}/assign
Authorization: Bearer {token}

{
  "agentId": "agent-uuid"
}
```

### Update Priority
```http
PATCH /tickets/{ticketId}/priority
Authorization: Bearer {token}

{
  "priority": "urgent"
}
```

### Add Satisfaction Score
```http
POST /tickets/{ticketId}/satisfaction
Authorization: Bearer {token}

{
  "score": 5, // 1-5
  "feedback": "Great service!"
}
```

### Escalate Ticket
```http
POST /tickets/{ticketId}/escalate
Authorization: Bearer {token}

{
  "reason": "Customer requested human agent"
}
```

### Get Ticket Statistics
```http
GET /tickets/statistics
Authorization: Bearer {token}
```

### Search Tickets
```http
GET /tickets/search?q=password&page=1&limit=20
Authorization: Bearer {token}
```

---

## 💬 Chat & Messaging

### Add Message to Ticket
```http
POST /tickets/{ticketId}/messages
Authorization: Bearer {token}

{
  "content": "I need help with...",
  "isInternal": false // true for agent notes
}
```

### Get AI Response
```http
POST /tickets/{ticketId}/ai-response
Authorization: Bearer {token}

{
  "message": "How do I reset my password?"
}
```

**AI Response includes:**
- Generated answer
- Confidence score
- Source documents
- Escalation flag (if needed)

### Get Ticket Messages
```http
GET /tickets/{ticketId}/messages?includeInternal=false
Authorization: Bearer {token}
```

### Send Message (HTTP Fallback)
```http
POST /chat/messages
Authorization: Bearer {token}

{
  "ticketId": "ticket-uuid",
  "content": "Message content"
}
```

### Get Online Users
```http
GET /chat/online-users
Authorization: Bearer {token}
```

### Check User Online Status
```http
GET /chat/online-status/{userId}
Authorization: Bearer {token}
```

---

## 📊 Analytics

### Dashboard Overview
```http
GET /analytics/dashboard?startDate=2024-01-01&endDate=2024-12-31
Authorization: Bearer {token}
```

**Returns:**
- Total tickets, open, resolved, closed
- Avg resolution time
- Avg first response time
- AI handling rate
- Escalation rate
- Sentiment distribution
- Category distribution

### Ticket Trends
```http
GET /analytics/trends?days=30
Authorization: Bearer {token}
```

### Agent Performance
```http
GET /analytics/agents/{agentId}
Authorization: Bearer {token}
```

**Metrics:**
- Tickets handled
- Resolution rate
- Avg response time
- Customer satisfaction

### AI Performance
```http
GET /analytics/ai-performance?startDate=2024-01-01
Authorization: Bearer {token}
```

**Metrics:**
- AI responses count
- Success rate
- Avg confidence
- Escalation rate

### Customer Satisfaction
```http
GET /analytics/satisfaction
Authorization: Bearer {token}
```

**Returns:**
- Avg CSAT score
- NPS (Net Promoter Score)
- Score distribution

### Generate Custom Report
```http
POST /analytics/reports
Authorization: Bearer {token}

{
  "startDate": "2024-01-01",
  "endDate": "2024-12-31",
  "metrics": ["overview", "trends", "agents", "ai", "satisfaction"],
  "groupBy": "week" // day, week, month
}
```

---

## 🔄 WebSocket Events

See [WEBSOCKET.md](./WEBSOCKET.md) for complete WebSocket documentation.

**Connection:**
```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: { token: 'your-jwt-token' }
});
```

**Key Events:**
- `join-ticket`: Join ticket room
- `send-message`: Send real-time message
- `request-ai-response`: Get AI help
- `typing-start/stop`: Typing indicators
- `new-message`: Receive messages
- `ai-response`: Receive AI replies
- `ticket-escalated`: Escalation notice

---

## ❌ Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional additional details
  },
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Common Error Codes:**
- `VALIDATION_ERROR` (400): Invalid input
- `AUTHENTICATION_ERROR` (401): Auth required/failed
- `AUTHORIZATION_ERROR` (403): Insufficient permissions
- `NOT_FOUND` (404): Resource not found
- `CONFLICT_ERROR` (409): Resource conflict
- `RATE_LIMIT_ERROR` (429): Too many requests
- `AI_SERVICE_ERROR` (503): AI service unavailable
- `INTERNAL_SERVER_ERROR` (500): Server error

**Rate Limits:**
- General API: 100 requests per 15 minutes
- Auth endpoints: 5 attempts per 15 minutes
- AI endpoints: 10 requests per minute

---

## 🔒 Authorization

**Roles:**
- `CUSTOMER`: Can create tickets, view own tickets, chat
- `AGENT`: Can view assigned tickets, update status, access analytics
- `ADMIN`: Full access to all resources

**Role-Based Endpoints:**
- Most endpoints: Authenticated users
- Agent/Admin only: Ticket assignment, status updates, detailed analytics
- Admin only: Custom reports, user management

---

## 📝 Best Practices

1. **Always include Authorization header** with valid JWT
2. **Use WebSocket** for real-time features (chat, notifications)
3. **Handle rate limits** with exponential backoff
4. **Validate input** on client side before sending
5. **Use pagination** for list endpoints
6. **Check error responses** and handle appropriately
7. **Refresh tokens** before they expire
8. **Log out** when done to invalidate tokens

---

## 🚀 Quick Start Example

```javascript
// 1. Login
const loginResponse = await fetch('http://localhost:3000/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    email: 'user@example.com',
    password: 'Password123!'
  })
});
const { data } = await loginResponse.json();
const token = data.accessToken;

// 2. Create Ticket
const ticketResponse = await fetch('http://localhost:3000/api/v1/tickets', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    subject: 'Need help',
    description: 'How do I reset my password?'
  })
});
const ticket = await ticketResponse.json();

// 3. Get AI Response
const aiResponse = await fetch(`http://localhost:3000/api/v1/tickets/${ticket.data.id}/ai-response`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    message: 'How do I reset my password?'
  })
});
const aiAnswer = await aiResponse.json();
console.log(aiAnswer.data.content);
```

---

For more details, see:
- [WebSocket API](./WEBSOCKET.md)
- [README](./README.md)
- [Deployment Guide](../infrastructure/AWS.md)

