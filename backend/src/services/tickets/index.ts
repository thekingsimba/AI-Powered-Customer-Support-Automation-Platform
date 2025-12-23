/**
 * Ticket Services Index
 * Central export for ticket-related services
 */

import ticketService from './ticket.service';
import messageService from './message.service';
import escalationService from './escalation.service';

export { ticketService, messageService, escalationService };

export default {
  ticket: ticketService,
  message: messageService,
  escalation: escalationService,
};

