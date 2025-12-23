/**
 * Migration: Create Tickets Table
 */

import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('tickets', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'CASCADE',
    },
    subject: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        'open',
        'in_progress',
        'waiting_on_customer',
        'escalated',
        'resolved',
        'closed'
      ),
      allowNull: false,
      defaultValue: 'open',
    },
    priority: {
      type: DataTypes.ENUM('low', 'medium', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'medium',
    },
    category: {
      type: DataTypes.ENUM(
        'billing',
        'technical',
        'feature_request',
        'bug_report',
        'account',
        'general',
        'other'
      ),
      allowNull: false,
      defaultValue: 'general',
    },
    sentiment: {
      type: DataTypes.ENUM('positive', 'neutral', 'negative'),
      allowNull: false,
      defaultValue: 'neutral',
    },
    assigned_agent_id: {
      type: DataTypes.UUID,
      allowNull: true,
      references: {
        model: 'users',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    },
    tags: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    metadata: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
    ai_handled: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    escalation_reason: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    ai_attempts: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    ai_confidence: {
      type: DataTypes.FLOAT,
      allowNull: true,
    },
    first_response_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    resolved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    closed_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    customer_satisfaction_score: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    customer_feedback: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
    },
  });

  // Create indexes
  await queryInterface.addIndex('tickets', ['user_id']);
  await queryInterface.addIndex('tickets', ['status']);
  await queryInterface.addIndex('tickets', ['priority']);
  await queryInterface.addIndex('tickets', ['category']);
  await queryInterface.addIndex('tickets', ['assigned_agent_id']);
  await queryInterface.addIndex('tickets', ['created_at']);
  await queryInterface.addIndex('tickets', ['user_id', 'status']);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('tickets');
}

