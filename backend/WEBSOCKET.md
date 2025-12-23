# WebSocket API Documentation

Real-time communication using Socket.io for the AI Support Platform.

## Connection

### Client Connection

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000', {
  auth: {
    token: 'your-jwt-token'
  }
});

// Or with Authorization header
const socket = io('http://localhost:3000', {
  extraHeaders: {
    Authorization: 'Bearer your-jwt-token'
  }
});
```

### Connection Events

```javascript
// Connection successful
socket.on('connected', (data) => {
  console.log('Connected:', data);
  // { socketId, userId, timestamp }
});

// Connection error
socket.on('connect_error', (error) => {
  console.error('Connection failed:', error.message);
});

// Disconnected
socket.on('disconnect', (reason) => {
  console.log('Disconnected:', reason);
});
```

## Ticket Room Management

### Join Ticket Room

```javascript
socket.emit('join-ticket', { ticketId: 'ticket-uuid' });

socket.on('ticket-joined', (data) => {
  console.log('Joined ticket:', data.ticketId);
});

socket.on('user-joined-ticket', (data) => {
  console.log('User joined:', data.userId);
});
```

### Leave Ticket Room

```javascript
socket.emit('leave-ticket', { ticketId: 'ticket-uuid' });

socket.on('user-left-ticket', (data) => {
  console.log('User left:', data.userId);
});
```

## Messaging

### Send Message

```javascript
socket.emit('send-message', {
  ticketId: 'ticket-uuid',
  content: 'Hello, I need help!',
  isInternal: false
});

socket.on('message-sent', (data) => {
  console.log('Message sent at:', data.timestamp);
});

// Other users receive
socket.on('new-message', (data) => {
  console.log('New message:', data);
  // { ticketId, senderId, content, isInternal, timestamp }
});

// Message created in database
socket.on('message-created', (data) => {
  console.log('Message saved:', data.message);
});
```

### Request AI Response

```javascript
socket.emit('request-ai-response', {
  ticketId: 'ticket-uuid',
  message: 'How do I reset my password?'
});

// AI is processing
socket.on('ai-thinking', (data) => {
  console.log('AI is thinking...');
});

// AI response received
socket.on('ai-response', (data) => {
  console.log('AI says:', data.message.content);
  console.log('Confidence:', data.message.confidence);
});

// Ticket escalated if AI confidence too low
socket.on('ticket-escalated', (data) => {
  console.log('Ticket escalated:', data.reason);
});

// AI error
socket.on('ai-error', (data) => {
  console.error('AI error:', data.error);
});
```

## Typing Indicators

### Start Typing

```javascript
socket.emit('typing-start', { ticketId: 'ticket-uuid' });
```

### Stop Typing

```javascript
socket.emit('typing-stop', { ticketId: 'ticket-uuid' });
```

### Receive Typing Events

```javascript
socket.on('user-typing', (data) => {
  if (data.isTyping) {
    console.log(`${data.userId} is typing...`);
  } else {
    console.log(`${data.userId} stopped typing`);
  }
});
```

## Message Read Status

### Mark as Read

```javascript
socket.emit('mark-read', {
  messageId: 'message-uuid',
  ticketId: 'ticket-uuid'
});

socket.on('message-read', (data) => {
  console.log('Message read by:', data.userId);
});
```

## User Presence

### User Status

```javascript
socket.on('user-status', (data) => {
  console.log(`${data.userId} is ${data.status}`);
  // status: 'online' | 'offline'
});
```

### Agent Status

```javascript
socket.on('agent-status', (data) => {
  console.log(`Agent ${data.agentId} is ${data.status}`);
  // status: 'online' | 'offline' | 'busy'
});
```

## Ticket Events

### Ticket Status Changed

```javascript
socket.on('ticket-status-changed', (data) => {
  console.log('Ticket status:', data.status);
  console.log('Changed by:', data.changedBy);
});
```

### Ticket Assigned

```javascript
socket.on('ticket-assigned', (data) => {
  console.log('Ticket assigned to:', data.agentId);
});

// Agent receives
socket.on('new-ticket-assigned', (data) => {
  console.log('You have a new ticket:', data.ticketId);
});
```

### New Ticket Created

```javascript
// Agents receive this
socket.on('new-ticket-created', (data) => {
  console.log('New ticket:', data.ticketId);
  console.log('Category:', data.category);
});
```

## Error Handling

```javascript
socket.on('error', (data) => {
  console.error('Socket error:', data.message);
});
```

## Example: Complete Chat Implementation

```javascript
import { io } from 'socket.io-client';

class ChatClient {
  constructor(token) {
    this.socket = io('http://localhost:3000', {
      auth: { token }
    });
    
    this.setupListeners();
  }
  
  setupListeners() {
    this.socket.on('connected', (data) => {
      console.log('Connected:', data.userId);
    });
    
    this.socket.on('new-message', (data) => {
      this.displayMessage(data);
    });
    
    this.socket.on('ai-response', (data) => {
      this.displayAIMessage(data.message);
    });
    
    this.socket.on('user-typing', (data) => {
      this.showTypingIndicator(data.userId, data.isTyping);
    });
    
    this.socket.on('ticket-escalated', (data) => {
      this.showEscalationNotice(data.reason);
    });
  }
  
  joinTicket(ticketId) {
    this.socket.emit('join-ticket', { ticketId });
  }
  
  sendMessage(ticketId, content) {
    this.socket.emit('send-message', {
      ticketId,
      content,
      isInternal: false
    });
  }
  
  requestAIHelp(ticketId, message) {
    this.socket.emit('request-ai-response', {
      ticketId,
      message
    });
  }
  
  startTyping(ticketId) {
    this.socket.emit('typing-start', { ticketId });
  }
  
  stopTyping(ticketId) {
    this.socket.emit('typing-stop', { ticketId });
  }
  
  disconnect() {
    this.socket.disconnect();
  }
}

// Usage
const chat = new ChatClient('your-jwt-token');
chat.joinTicket('ticket-123');
chat.sendMessage('ticket-123', 'Hello!');
chat.requestAIHelp('ticket-123', 'How do I reset my password?');
```

## HTTP Fallback API

For clients that cannot use WebSocket:

### Send Message

```bash
POST /api/v1/chat/messages
Authorization: Bearer <token>
Content-Type: application/json

{
  "ticketId": "ticket-uuid",
  "content": "Hello!",
  "isInternal": false
}
```

### Get AI Response

```bash
POST /api/v1/chat/ai-response
Authorization: Bearer <token>
Content-Type: application/json

{
  "ticketId": "ticket-uuid",
  "message": "How do I reset my password?"
}
```

### Check Online Users

```bash
GET /api/v1/chat/online-users
Authorization: Bearer <token>
```

### Check User Online Status

```bash
GET /api/v1/chat/online-status/:userId
Authorization: Bearer <token>
```

## Best Practices

1. **Always authenticate** - Include JWT token in connection
2. **Handle reconnection** - Implement automatic reconnection logic
3. **Join rooms** - Join ticket rooms before sending messages
4. **Leave rooms** - Clean up by leaving rooms when done
5. **Handle errors** - Listen for error events
6. **Typing indicators** - Debounce typing events (stop after 3s of inactivity)
7. **Presence** - Use presence events for user availability
8. **Fallback** - Use HTTP API if WebSocket unavailable

## Security

- JWT authentication required for all connections
- Users can only join tickets they have access to
- Messages are validated before broadcasting
- Rate limiting applied on AI requests
- All events are logged for audit

## Performance

- Connection pooling enabled
- Ping/pong every 25 seconds
- Automatic cleanup of disconnected clients
- Message queuing for offline users
- Horizontal scaling ready with Redis adapter (future)

