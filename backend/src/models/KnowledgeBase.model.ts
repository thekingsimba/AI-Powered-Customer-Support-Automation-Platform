/**
 * Knowledge Base Model
 * Represents documents in the knowledge base for RAG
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
  Index,
} from 'sequelize-typescript';
import { KnowledgeBaseType } from '../types';

@Table({
  tableName: 'knowledge_base',
  timestamps: true,
  underscored: true,
  indexes: [
    { fields: ['type'] },
    { fields: ['is_active'] },
    { fields: ['embedding_id'] },
  ],
})
export default class KnowledgeBase extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id!: string;

  @AllowNull(false)
  @Column(DataType.STRING(500))
  title!: string;

  @AllowNull(false)
  @Column(DataType.TEXT)
  content!: string;

  @AllowNull(false)
  @Index
  @Column(DataType.ENUM(...Object.values(KnowledgeBaseType)))
  type!: KnowledgeBaseType;

  @AllowNull(false)
  @Unique
  @Index
  @Column(DataType.STRING)
  embedding_id!: string;

  @Default({})
  @Column(DataType.JSONB)
  metadata!: Record<string, any>;

  @Default([])
  @Column(DataType.ARRAY(DataType.STRING))
  tags!: string[];

  @Default(true)
  @Index
  @Column(DataType.BOOLEAN)
  is_active!: boolean;

  @Column(DataType.STRING)
  source_url?: string;

  @Column(DataType.STRING)
  author?: string;

  @Column(DataType.INTEGER)
  view_count?: number;

  @Column(DataType.INTEGER)
  helpful_count?: number;

  @Column(DataType.INTEGER)
  not_helpful_count?: number;

  @Column(DataType.DATE)
  last_reviewed_at?: Date;

  @CreatedAt
  @Column(DataType.DATE)
  created_at!: Date;

  @UpdatedAt
  @Column(DataType.DATE)
  updated_at!: Date;

  // Virtual fields
  get helpfulness_score(): number {
    const total = (this.helpful_count || 0) + (this.not_helpful_count || 0);
    if (total === 0) return 0;
    return ((this.helpful_count || 0) / total) * 100;
  }
}

