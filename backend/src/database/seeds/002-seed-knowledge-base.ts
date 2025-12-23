/**
 * Seed: Create Sample Knowledge Base Articles
 */

import { v4 as uuidv4 } from 'uuid';
import { QueryInterface } from 'sequelize';
import { KnowledgeBaseType } from '../../types';

export async function up(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.bulkInsert('knowledge_base', [
    {
      id: uuidv4(),
      title: 'How to reset your password',
      content: `To reset your password:
1. Click on "Forgot Password" on the login page
2. Enter your email address
3. Check your email for a reset link
4. Click the link and create a new password
5. Your password must be at least 8 characters and include uppercase, lowercase, numbers, and special characters`,
      type: KnowledgeBaseType.FAQ,
      embedding_id: `kb-${uuidv4()}`,
      tags: ['password', 'account', 'security'],
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: uuidv4(),
      title: 'Billing and Payment Information',
      content: `Our billing system accepts major credit cards and PayPal. 
Invoices are sent monthly to your registered email address.
You can update your payment method in Account Settings > Billing.
For billing disputes, please contact our support team within 30 days.`,
      type: KnowledgeBaseType.FAQ,
      embedding_id: `kb-${uuidv4()}`,
      tags: ['billing', 'payment', 'invoice'],
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: uuidv4(),
      title: 'API Documentation - Getting Started',
      content: `Welcome to our API! To get started:
1. Generate an API key in your dashboard
2. Include the key in the Authorization header
3. Make requests to https://api.example.com/v1/
4. Check our full documentation for endpoint details
Rate limits: 1000 requests per hour for free tier`,
      type: KnowledgeBaseType.DOCUMENTATION,
      embedding_id: `kb-${uuidv4()}`,
      tags: ['api', 'documentation', 'developer'],
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: uuidv4(),
      title: 'Troubleshooting Connection Issues',
      content: `If you're experiencing connection issues:
1. Check your internet connection
2. Clear your browser cache and cookies
3. Try a different browser
4. Disable VPN if active
5. Check our status page for any ongoing incidents
If the problem persists, contact support with error details.`,
      type: KnowledgeBaseType.ARTICLE,
      embedding_id: `kb-${uuidv4()}`,
      tags: ['troubleshooting', 'technical', 'connection'],
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.bulkDelete('knowledge_base', {});
}

