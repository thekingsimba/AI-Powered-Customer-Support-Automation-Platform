/**
 * WebSocket Services Index
 * Central export for WebSocket-related services
 */

import websocketService from './websocket.service';
import chatService from './chat.service';

export { websocketService, chatService };

export default {
  websocket: websocketService,
  chat: chatService,
};

