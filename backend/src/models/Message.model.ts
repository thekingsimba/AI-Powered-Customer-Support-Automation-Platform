/**
 * Message Model
 * Represents messages within tickets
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
  Index,
} from 'sequelize-typescript';
import { MessageSender } from '../types';
import User from './User.model';
import Ticket from './Ticket.model';

@Table({
  tableName: 'messages',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['ticket_id', 'created_at'] },
    { fields: ['sender_id'] },
  ],
})
export default class Message extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id!: string;

  @ForeignKey(() => Ticket)
  @AllowNull(false)
  @Index
  @Column(DataType.UUID)
  ticket_id!: string;

  @ForeignKey(() => User)
  @AllowNull(false)
  @Index
  @Column(DataType.UUID)
  sender_id!: string;

  @AllowNull(false)
  @Column(DataType.ENUM(...Object.values(MessageSender)))
  sender_type!: MessageSender;

  @AllowNull(false)
  @Column(DataType.TEXT)
  content!: string;

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_ai_generated!: boolean;

  @Column(DataType.FLOAT)
  confidence?: number;

  @Column(DataType.ARRAY(DataType.STRING))
  sources?: string[];

  @Default({})
  @Column(DataType.JSONB)
  metadata!: Record<string, any>;

  @Column(DataType.ARRAY(DataType.STRING))
  attachments?: string[];

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_internal!: boolean;

  @Default(false)
  @Column(DataType.BOOLEAN)
  is_read!: boolean;

  @Column(DataType.DATE)
  read_at?: Date;

  @CreatedAt
  @Column(DataType.DATE)
  created_at!: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updated_at!: Date;

  // Associations
  @BelongsTo(() => Ticket)
  ticket!: Ticket;

  @BelongsTo(() => User, 'sender_id')
  sender!: User;
}

