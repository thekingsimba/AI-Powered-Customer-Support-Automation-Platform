export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

export enum UserRole {
  ADMIN = 'admin',
  AGENT = 'agent',
  CUSTOMER = 'customer',
}

export interface LoginResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
}

export interface Ticket {
  id: string;
  subject: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: string;
  customerId: string;
  assignedAgentId?: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export enum TicketStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  PENDING_CUSTOMER = 'pending_customer',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

export enum TicketPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export interface Message {
  id: string;
  ticketId: string;
  content: string;
  senderId: string;
  senderType: 'customer' | 'agent' | 'ai';
  sentiment?: string;
  urgency?: string;
  createdAt: Date;
}

export interface CreateTicketDto {
  subject: string;
  description: string;
  category?: string;
  priority?: TicketPriority;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AnalyticsSummary {
  totalTickets: number;
  openTickets: number;
  resolvedTickets: number;
  avgResolutionTime: number;
  customerSatisfaction: number;
  aiResolutionRate: number;
}

export interface TicketTrend {
  date: string;
  count: number;
  status: TicketStatus;
}

export interface AgentPerformance {
  agentId: string;
  agentName: string;
  ticketsHandled: number;
  avgResolutionTime: number;
  customerRating: number;
}

export interface AIResponse {
  response: string;
  confidence: number;
  sources: string[];
  shouldEscalate: boolean;
}

