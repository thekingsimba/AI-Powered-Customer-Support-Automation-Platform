/**
 * Migration: Create Knowledge Base Table
 */

import { QueryInterface, DataTypes } from 'sequelize';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.createTable('knowledge_base', {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    title: {
      type: DataTypes.STRING(500),
      allowNull: false,
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    type: {
      type: DataTypes.ENUM('faq', 'documentation', 'ticket', 'article'),
      allowNull: false,
    },
    embedding_id: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    metadata: {
      type: DataTypes.JSONB,
      defaultValue: {},
    },
    tags: {
      type: DataTypes.ARRAY(DataTypes.STRING),
      defaultValue: [],
    },
    is_active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    source_url: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    author: {
      type: DataTypes.STRING,
      allowNull: true,
    },
    view_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    helpful_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    not_helpful_count: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    last_reviewed_at: {
      type: DataTypes.DATE,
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
  await queryInterface.addIndex('knowledge_base', ['type']);
  await queryInterface.addIndex('knowledge_base', ['is_active']);
  await queryInterface.addIndex('knowledge_base', ['embedding_id']);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.dropTable('knowledge_base');
}

