/**
 * User Model
 * Represents users in the system (customers, agents, admins)
 */

import {
  Table,
  Column,
  Model,
  DataType,
  PrimaryKey,
  Default,
  Unique,
  AllowNull,
  CreatedAt,
  UpdatedAt,
  HasMany,
  Index,
} from 'sequelize-typescript';
import { UserRole } from '../types';
import Ticket from './Ticket.model';
import Message from './Message.model';

@Table({
  tableName: 'users',
  timestamps: true,
  underscored: true,
})
export default class User extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id!: string;

  @Unique
  @AllowNull(false)
  @Index
  @Column(DataType.STRING)
  email!: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  password_hash!: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  first_name!: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  last_name!: string;

  @AllowNull(false)
  @Default(UserRole.CUSTOMER)
  @Index
  @Column(DataType.ENUM(...Object.values(UserRole)))
  role!: UserRole;

  @Default(true)
  @Column(DataType.BOOLEAN)
  is_active!: boolean;

  @Column(DataType.STRING)
  phone?: string;

  @Column(DataType.STRING)
  avatar_url?: string;

  @Column(DataType.TEXT)
  bio?: string;

  @Column(DataType.JSONB)
  preferences?: Record<string, any>;

  @Column(DataType.DATE)
  last_login_at?: Date;

  @Column(DataType.STRING)
  refresh_token?: string;

  @Column(DataType.DATE)
  refresh_token_expires_at?: Date;

  @Column(DataType.STRING)
  password_reset_token?: string;

  @Column(DataType.DATE)
  password_reset_expires_at?: Date;

  @Column(DataType.DATE)
  email_verified_at?: Date;

  @CreatedAt
  @Column(DataType.DATE)
  created_at!: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updated_at!: Date;

  // Associations
  @HasMany(() => Ticket, 'user_id')
  tickets!: Ticket[];

  @HasMany(() => Ticket, 'assigned_agent_id')
  assigned_tickets!: Ticket[];

  @HasMany(() => Message, 'sender_id')
  messages!: Message[];

  // Virtual fields
  get full_name(): string {
    return `${this.first_name} ${this.last_name}`;
  }

  // Instance methods
  toJSON(): any {
    const values = { ...this.get() };
    delete values.password_hash;
    delete values.refresh_token;
    delete values.password_reset_token;
    return values;
  }
}

