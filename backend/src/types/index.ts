/**
 * Core Type Definitions for AI Support Platform
 * Enterprise-grade type safety across the application
 */

export enum UserRole {
  CUSTOMER = 'customer',
  AGENT = 'agent',
  ADMIN = 'admin',
  SYSTEM = 'system',
}

export enum TicketStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  WAITING_ON_CUSTOMER = 'waiting_on_customer',
  ESCALATED = 'escalated',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

export enum TicketPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export enum TicketCategory {
  BILLING = 'billing',
  TECHNICAL = 'technical',
  FEATURE_REQUEST = 'feature_request',
  BUG_REPORT = 'bug_report',
  ACCOUNT = 'account',
  GENERAL = 'general',
  OTHER = 'other',
}

export enum Sentiment {
  POSITIVE = 'positive',
  NEUTRAL = 'neutral',
  NEGATIVE = 'negative',
}

export enum MessageSender {
  USER = 'user',
  AI = 'ai',
  AGENT = 'agent',
  SYSTEM = 'system',
}

export enum KnowledgeBaseType {
  FAQ = 'faq',
  DOCUMENTATION = 'documentation',
  TICKET = 'ticket',
  ARTICLE = 'article',
}

export interface IUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ITicket {
  id: string;
  userId: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  sentiment: Sentiment;
  assignedAgentId?: string;
  tags: string[];
  metadata: Record<string, any>;
  aiHandled: boolean;
  escalationReason?: string;
  resolvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface IMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderType: MessageSender;
  content: string;
  isAiGenerated: boolean;
  confidence?: number;
  sources?: string[];
  metadata: Record<string, any>;
  createdAt: Date;
}

export interface IKnowledgeBase {
  id: string;
  title: string;
  content: string;
  type: KnowledgeBaseType;
  embeddingId: string;
  metadata: Record<string, any>;
  tags: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IAIResponse {
  answer: string;
  confidence: number;
  sources: ISourceDocument[];
  shouldEscalate: boolean;
  escalationReason?: string;
  metadata: Record<string, any>;
}

export interface ISourceDocument {
  id: string;
  content: string;
  title: string;
  type: KnowledgeBaseType;
  score: number;
  metadata: Record<string, any>;
}

export interface IAnalytics {
  totalTickets: number;
  openTickets: number;
  closedTickets: number;
  avgResolutionTime: number;
  aiHandlingRate: number;
  escalationRate: number;
  sentimentDistribution: Record<Sentiment, number>;
  categoryDistribution: Record<TicketCategory, number>;
  agentPerformance: IAgentPerformance[];
}

export interface IAgentPerformance {
  agentId: string;
  agentName: string;
  ticketsHandled: number;
  avgResolutionTime: number;
  customerSatisfaction: number;
}

export interface IPaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

export interface IPaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface IApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: IApiError;
  timestamp: Date;
}

export interface IApiError {
  code: string;
  message: string;
  details?: any;
  stack?: string;
}

export interface IJwtPayload {
  userId: string;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

export interface IEscalationRule {
  sentiment: Sentiment[];
  confidenceThreshold: number;
  maxAiAttempts: number;
  timeoutMs: number;
}

export interface IRAGConfig {
  topK: number;
  chunkSize: number;
  chunkOverlap: number;
  confidenceThreshold: number;
}

