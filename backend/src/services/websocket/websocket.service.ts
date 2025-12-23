/**
 * WebSocket Service
 * Manages real-time communication with Socket.io
 */

import { Server as HTTPServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User } from '../../models';
import config from '../../config';
import { IJwtPayload, UserRole } from '../../types';
import logger from '../../utils/logger';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: UserRole;
  user?: User;
}

export class WebSocketService {
  private io: Server | null = null;
  private onlineUsers: Map<string, Set<string>> = new Map(); // userId -> Set of socketIds

  /**
   * Initialize Socket.io server
   */
  initialize(httpServer: HTTPServer): void {
    this.io = new Server(httpServer, {
      cors: {
        origin: config.cors.origin,
        credentials: config.cors.credentials,
      },
      pingInterval: config.websocket.pingInterval,
      pingTimeout: config.websocket.pingTimeout,
    });

    // Authentication middleware
    this.io.use(this.authMiddleware.bind(this));

    // Connection handler
    this.io.on('connection', this.handleConnection.bind(this));

    logger.info('✅ WebSocket server initialized');
  }

  /**
   * Authentication middleware for WebSocket connections
   */
  private async authMiddleware(socket: AuthenticatedSocket, next: (err?: Error) => void) {
    try {
      const token = socket.handshake.auth.token || socket.handshake.headers.authorization;

      if (!token) {
        return next(new Error('Authentication required'));
      }

      // Remove 'Bearer ' prefix if present
      const cleanToken = token.replace('Bearer ', '');

      // Verify JWT
      const decoded = jwt.verify(cleanToken, config.jwt.secret) as IJwtPayload;

      // Find user
      const user = await User.findByPk(decoded.userId);
      if (!user || !user.is_active) {
        return next(new Error('User not found or inactive'));
      }

      // Attach user info to socket
      socket.userId = user.id;
      socket.userRole = user.role;
      socket.user = user;

      next();
    } catch (error) {
      logger.error('WebSocket authentication failed', { error });
      next(new Error('Authentication failed'));
    }
  }

  /**
   * Handle new WebSocket connection
   */
  private handleConnection(socket: AuthenticatedSocket): void {
    const userId = socket.userId!;
    const userRole = socket.userRole!;

    logger.info('WebSocket client connected', {
      socketId: socket.id,
      userId,
      userRole,
    });

    // Track online user
    this.addOnlineUser(userId, socket.id);

    // Send connection confirmation
    socket.emit('connected', {
      socketId: socket.id,
      userId,
      timestamp: new Date(),
    });

    // Broadcast user online status
    this.broadcastUserStatus(userId, 'online');

    // Join user's personal room
    socket.join(`user:${userId}`);

    // Event handlers
    socket.on('join-ticket', (data) => this.handleJoinTicket(socket, data));
    socket.on('leave-ticket', (data) => this.handleLeaveTicket(socket, data));
    socket.on('send-message', (data) => this.handleSendMessage(socket, data));
    socket.on('typing-start', (data) => this.handleTypingStart(socket, data));
    socket.on('typing-stop', (data) => this.handleTypingStop(socket, data));
    socket.on('request-ai-response', (data) => this.handleAIRequest(socket, data));
    socket.on('mark-read', (data) => this.handleMarkRead(socket, data));

    // Disconnection handler
    socket.on('disconnect', () => this.handleDisconnect(socket));
  }

  /**
   * Handle joining a ticket room
   */
  private handleJoinTicket(socket: AuthenticatedSocket, data: { ticketId: string }): void {
    const { ticketId } = data;
    const userId = socket.userId!;

    socket.join(`ticket:${ticketId}`);

    logger.info('User joined ticket room', { userId, ticketId, socketId: socket.id });

    // Notify others in the room
    socket.to(`ticket:${ticketId}`).emit('user-joined-ticket', {
      userId,
      ticketId,
      timestamp: new Date(),
    });

    // Send confirmation
    socket.emit('ticket-joined', { ticketId });
  }

  /**
   * Handle leaving a ticket room
   */
  private handleLeaveTicket(socket: AuthenticatedSocket, data: { ticketId: string }): void {
    const { ticketId } = data;
    const userId = socket.userId!;

    socket.leave(`ticket:${ticketId}`);

    logger.info('User left ticket room', { userId, ticketId });

    // Notify others
    socket.to(`ticket:${ticketId}`).emit('user-left-ticket', {
      userId,
      ticketId,
      timestamp: new Date(),
    });
  }

  /**
   * Handle sending a message
   */
  private async handleSendMessage(
    socket: AuthenticatedSocket,
    data: { ticketId: string; content: string; isInternal?: boolean }
  ): Promise<void> {
    try {
      const { ticketId, content, isInternal } = data;
      const userId = socket.userId!;

      logger.info('Message received via WebSocket', { userId, ticketId });

      // The actual message creation will be handled by the message service
      // This event is primarily for real-time notification
      
      // Broadcast to ticket room
      this.io!.to(`ticket:${ticketId}`).emit('new-message', {
        ticketId,
        senderId: userId,
        content,
        isInternal: isInternal || false,
        timestamp: new Date(),
      });

      // Send confirmation to sender
      socket.emit('message-sent', { ticketId, timestamp: new Date() });
    } catch (error) {
      logger.error('Error handling WebSocket message', { error });
      socket.emit('error', { message: 'Failed to send message' });
    }
  }

  /**
   * Handle typing indicator start
   */
  private handleTypingStart(
    socket: AuthenticatedSocket,
    data: { ticketId: string }
  ): void {
    const { ticketId } = data;
    const userId = socket.userId!;

    // Broadcast to others in ticket room
    socket.to(`ticket:${ticketId}`).emit('user-typing', {
      userId,
      ticketId,
      isTyping: true,
    });
  }

  /**
   * Handle typing indicator stop
   */
  private handleTypingStop(
    socket: AuthenticatedSocket,
    data: { ticketId: string }
  ): void {
    const { ticketId } = data;
    const userId = socket.userId!;

    socket.to(`ticket:${ticketId}`).emit('user-typing', {
      userId,
      ticketId,
      isTyping: false,
    });
  }

  /**
   * Handle AI response request
   */
  private handleAIRequest(
    socket: AuthenticatedSocket,
    data: { ticketId: string; message: string }
  ): void {
    const { ticketId, message } = data;
    const userId = socket.userId!;

    logger.info('AI response requested via WebSocket', { userId, ticketId });

    // Emit AI processing event
    this.io!.to(`ticket:${ticketId}`).emit('ai-processing', {
      ticketId,
      timestamp: new Date(),
    });

    // The actual AI processing will be handled by the message service
    // This is just for real-time feedback
  }

  /**
   * Handle mark message as read
   */
  private handleMarkRead(
    socket: AuthenticatedSocket,
    data: { messageId: string; ticketId: string }
  ): void {
    const { messageId, ticketId } = data;
    const userId = socket.userId!;

    // Broadcast read status to ticket room
    this.io!.to(`ticket:${ticketId}`).emit('message-read', {
      messageId,
      ticketId,
      userId,
      timestamp: new Date(),
    });
  }

  /**
   * Handle disconnect
   */
  private handleDisconnect(socket: AuthenticatedSocket): void {
    const userId = socket.userId!;

    logger.info('WebSocket client disconnected', {
      socketId: socket.id,
      userId,
    });

    // Remove from online users
    this.removeOnlineUser(userId, socket.id);

    // Broadcast offline status if no more connections
    if (!this.isUserOnline(userId)) {
      this.broadcastUserStatus(userId, 'offline');
    }
  }

  /**
   * Send message to specific ticket room
   */
  sendToTicket(ticketId: string, event: string, data: any): void {
    if (this.io) {
      this.io.to(`ticket:${ticketId}`).emit(event, data);
    }
  }

  /**
   * Send message to specific user
   */
  sendToUser(userId: string, event: string, data: any): void {
    if (this.io) {
      this.io.to(`user:${userId}`).emit(event, data);
    }
  }

  /**
   * Broadcast to all connected clients
   */
  broadcast(event: string, data: any): void {
    if (this.io) {
      this.io.emit(event, data);
    }
  }

  /**
   * Add user to online users map
   */
  private addOnlineUser(userId: string, socketId: string): void {
    if (!this.onlineUsers.has(userId)) {
      this.onlineUsers.set(userId, new Set());
    }
    this.onlineUsers.get(userId)!.add(socketId);
  }

  /**
   * Remove user from online users map
   */
  private removeOnlineUser(userId: string, socketId: string): void {
    const sockets = this.onlineUsers.get(userId);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.onlineUsers.delete(userId);
      }
    }
  }

  /**
   * Check if user is online
   */
  isUserOnline(userId: string): boolean {
    return this.onlineUsers.has(userId) && this.onlineUsers.get(userId)!.size > 0;
  }

  /**
   * Get online users count
   */
  getOnlineUsersCount(): number {
    return this.onlineUsers.size;
  }

  /**
   * Get all online user IDs
   */
  getOnlineUserIds(): string[] {
    return Array.from(this.onlineUsers.keys());
  }

  /**
   * Broadcast user status change
   */
  private broadcastUserStatus(userId: string, status: 'online' | 'offline'): void {
    if (this.io) {
      this.io.emit('user-status', {
        userId,
        status,
        timestamp: new Date(),
      });
    }
  }

  /**
   * Get Socket.io instance
   */
  getIO(): Server | null {
    return this.io;
  }

  /**
   * Shutdown WebSocket server
   */
  async shutdown(): Promise<void> {
    if (this.io) {
      logger.info('Shutting down WebSocket server...');
      await this.io.close();
      this.io = null;
      this.onlineUsers.clear();
      logger.info('✅ WebSocket server shut down');
    }
  }
}

export default new WebSocketService();

