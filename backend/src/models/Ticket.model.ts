/**
 * Ticket Model
 * Represents support tickets in the system
 */

import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  Default,
  AllowNull,
  CreatedAt,
  UpdatedAt,
  ForeignKey,
  BelongsTo,
  HasMany,
  Index,
} from 'sequelize-typescript';
import { TicketStatus, TicketPriority, TicketCategory, Sentiment } from '../types';
import User from './User.model';
import Message from './Message.model';

@Table({
  tableName: 'tickets',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['status'] },
    { fields: ['priority'] },
    { fields: ['category'] },
    { fields: ['created_at'] },
    { fields: ['user_id', 'status'] },
  ],
})
export default class Ticket extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id!: string;

  @ForeignKey(() => User)
  @AllowNull(false)
  @Index
  @Column(DataType.UUID)
  user_id!: string;

  @AllowNull(false)
  @Column(DataType.STRING(500))
  subject!: string;

  @AllowNull(false)
  @Column(DataType.TEXT)
  description!: string;

  @AllowNull(false)
  @Default(TicketStatus.OPEN)
  @Index
  @Column(DataType.ENUM(...Object.values(TicketStatus)))
  status!: TicketStatus;

  @AllowNull(false)
  @Default(TicketPriority.MEDIUM)
  @Index
  @Column(DataType.ENUM(...Object.values(TicketPriority)))
  priority!: TicketPriority;

  @AllowNull(false)
  @Default(TicketCategory.GENERAL)
  @Index
  @Column(DataType.ENUM(...Object.values(TicketCategory)))
  category!: TicketCategory;

  @AllowNull(false)
  @Default(Sentiment.NEUTRAL)
  @Column(DataType.ENUM(...Object.values(Sentiment)))
  sentiment!: Sentiment;

  @ForeignKey(() => User)
  @Column(DataType.UUID)
  assigned_agent_id?: string;

  @Default([])
  @Column(DataType.ARRAY(DataType.STRING))
  tags!: string[];

  @Default({})
  @Column(DataType.JSONB)
  metadata!: Record<string, any>;

  @Default(false)
  @Column(DataType.BOOLEAN)
  ai_handled!: boolean;

  @Column(DataType.TEXT)
  escalation_reason?: string;

  @Column(DataType.INTEGER)
  ai_attempts?: number;

  @Column(DataType.FLOAT)
  ai_confidence?: number;

  @Column(DataType.DATE)
  first_response_at?: Date;

  @Column(DataType.DATE)
  resolved_at?: Date;

  @Column(DataType.DATE)
  closed_at?: Date;

  @Column(DataType.INTEGER)
  customer_satisfaction_score?: number;

  @Column(DataType.TEXT)
  customer_feedback?: string;

  @CreatedAt
  @Column(DataType.DATE)
  created_at!: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updated_at!: Date;

  // Associations
  @BelongsTo(() => User, 'user_id')
  user!: User;

  @BelongsTo(() => User, 'assigned_agent_id')
  assigned_agent?: User;

  @HasMany(() => Message)
  messages!: Message[];

  // Virtual fields
  get resolution_time(): number | null {
    if (!this.resolved_at) return null;
    return this.resolved_at.getTime() - this.created_at.getTime();
  }

  get is_open(): boolean {
    return [TicketStatus.OPEN, TicketStatus.IN_PROGRESS].includes(this.status);
  }

  get is_resolved(): boolean {
    return [TicketStatus.RESOLVED, TicketStatus.CLOSED].includes(this.status);
  }
}

