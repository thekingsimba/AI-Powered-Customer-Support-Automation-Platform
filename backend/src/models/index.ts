/**
 * Models Index
 * Central export for all database models
 */

import User from './User.model';
import Ticket from './Ticket.model';
import Message from './Message.model';
import KnowledgeBase from './KnowledgeBase.model';
import Analytics from './Analytics.model';

// Export all models
export { User, Ticket, Message, KnowledgeBase, Analytics };

// Export as array for easy iteration
export const models = [User, Ticket, Message, KnowledgeBase, Analytics];

export default {
  User,
  Ticket,
  Message,
  KnowledgeBase,
  Analytics,
};

