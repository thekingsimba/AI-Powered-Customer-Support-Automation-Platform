/**
 * Analytics Model
 * Stores aggregated analytics data for reporting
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
  Index,
} from 'sequelize-typescript';

@Table({
  tableName: 'analytics',
  timestamps: false,
  underscored: true,
  indexes: [
    { fields: ['date'] },
    { fields: ['metric_type'] },
    { fields: ['date', 'metric_type'] },
  ],
})
export default class Analytics extends Model {
  @PrimaryKey
  @Default(DataType.UUIDV4)
  @Column(DataType.UUID)
  id!: string;

  @AllowNull(false)
  @Index
  @Column(DataType.DATEONLY)
  date!: Date;

  @AllowNull(false)
  @Index
  @Column(DataType.STRING)
  metric_type!: string;

  @AllowNull(false)
  @Column(DataType.STRING)
  metric_name!: string;

  @AllowNull(false)
  @Column(DataType.FLOAT)
  value!: number;

  @Default({})
  @Column(DataType.JSONB)
  dimensions!: Record<string, any>;

  @CreatedAt
  @Column(DataType.DATE)
  created_at!: Date;
}

