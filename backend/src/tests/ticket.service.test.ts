/**
 * Ticket Service Tests
 * Example test suite demonstrating testing patterns
 */

import { ticketService } from '../services/tickets';
import { Ticket, User, Message } from '../models';
import { TicketStatus, TicketPriority, UserRole } from '../types';

// Mock dependencies
jest.mock('../models');
jest.mock('../services/ai');

describe('TicketService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('createTicket', () => {
    it('should create ticket with AI auto-classification', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        user_id: 'test-user-id',
        subject: 'Password reset issue',
        description: 'I cannot reset my password',
        status: TicketStatus.OPEN,
        priority: TicketPriority.MEDIUM,
        category: 'account',
        sentiment: 'neutral',
        toJSON: jest.fn().mockReturnValue({ id: 'test-ticket-id' }),
      };

      (Ticket.create as jest.Mock).mockResolvedValue(mockTicket);
      (Message.create as jest.Mock).mockResolvedValue({});

      const result = await ticketService.createTicket({
        userId: 'test-user-id',
        subject: 'Password reset issue',
        description: 'I cannot reset my password',
      });

      expect(result).toBeDefined();
      expect(Ticket.create).toHaveBeenCalled();
      expect(Message.create).toHaveBeenCalled();
    });

    it('should apply AI sentiment analysis', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        sentiment: 'negative',
      };

      (Ticket.create as jest.Mock).mockResolvedValue(mockTicket);
      (Message.create as jest.Mock).mockResolvedValue({});

      const result = await ticketService.createTicket({
        userId: 'test-user-id',
        subject: 'This is terrible!',
        description: 'Your service is awful',
      });

      expect(result.sentiment).toBe('negative');
    });
  });

  describe('getTicketById', () => {
    it('should return ticket with messages', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        user_id: 'test-user-id',
        messages: [],
      };

      (Ticket.findByPk as jest.Mock).mockResolvedValue(mockTicket);

      const result = await ticketService.getTicketById(
        'test-ticket-id',
        'test-user-id',
        UserRole.CUSTOMER
      );

      expect(result).toEqual(mockTicket);
      expect(Ticket.findByPk).toHaveBeenCalledWith('test-ticket-id', expect.any(Object));
    });

    it('should throw error for non-existent ticket', async () => {
      (Ticket.findByPk as jest.Mock).mockResolvedValue(null);

      await expect(
        ticketService.getTicketById('fake-id', 'user-id', UserRole.CUSTOMER)
      ).rejects.toThrow('Ticket not found');
    });

    it('should enforce authorization for customers', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        user_id: 'different-user-id',
      };

      (Ticket.findByPk as jest.Mock).mockResolvedValue(mockTicket);

      await expect(
        ticketService.getTicketById('test-ticket-id', 'test-user-id', UserRole.CUSTOMER)
      ).rejects.toThrow('You do not have access to this ticket');
    });
  });

  describe('listTickets', () => {
    it('should list tickets with pagination', async () => {
      const mockTickets = [
        { id: 'ticket-1' },
        { id: 'ticket-2' },
      ];

      (Ticket.findAndCountAll as jest.Mock).mockResolvedValue({
        count: 2,
        rows: mockTickets,
      });

      const result = await ticketService.listTickets('user-id', UserRole.CUSTOMER, {
        page: 1,
        limit: 20,
      });

      expect(result.data).toEqual(mockTickets);
      expect(result.pagination.total).toBe(2);
      expect(result.pagination.page).toBe(1);
    });

    it('should filter tickets by status', async () => {
      (Ticket.findAndCountAll as jest.Mock).mockResolvedValue({
        count: 1,
        rows: [{ id: 'ticket-1', status: TicketStatus.OPEN }],
      });

      await ticketService.listTickets('user-id', UserRole.CUSTOMER, {
        page: 1,
        limit: 20,
        status: TicketStatus.OPEN,
      });

      expect(Ticket.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: TicketStatus.OPEN,
          }),
        })
      );
    });
  });

  describe('updateTicketStatus', () => {
    it('should update ticket status', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        user_id: 'test-user-id',
        status: TicketStatus.OPEN,
        update: jest.fn().mockResolvedValue(true),
      };

      (Ticket.findByPk as jest.Mock).mockResolvedValue(mockTicket);

      await ticketService.updateTicketStatus(
        'test-ticket-id',
        TicketStatus.RESOLVED,
        'test-user-id',
        UserRole.AGENT
      );

      expect(mockTicket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          status: TicketStatus.RESOLVED,
        })
      );
    });

    it('should set resolved_at timestamp', async () => {
      const mockTicket = {
        id: 'test-ticket-id',
        user_id: 'test-user-id',
        resolved_at: null,
        update: jest.fn(),
      };

      (Ticket.findByPk as jest.Mock).mockResolvedValue(mockTicket);

      await ticketService.updateTicketStatus(
        'test-ticket-id',
        TicketStatus.RESOLVED,
        'test-user-id',
        UserRole.AGENT
      );

      expect(mockTicket.update).toHaveBeenCalledWith(
        expect.objectContaining({
          resolved_at: expect.any(Date),
        })
      );
    });
  });

  describe('getStatistics', () => {
    it('should return ticket statistics', async () => {
      (Ticket.count as jest.Mock)
        .mockResolvedValueOnce(100) // total
        .mockResolvedValueOnce(20) // open
        .mockResolvedValueOnce(30) // in progress
        .mockResolvedValueOnce(40) // resolved
        .mockResolvedValueOnce(10) // closed
        .mockResolvedValueOnce(5); // urgent

      const stats = await ticketService.getStatistics();

      expect(stats.totalTickets).toBe(100);
      expect(stats.openTickets).toBe(20);
      expect(stats.resolvedTickets).toBe(40);
      expect(stats.urgentTickets).toBe(5);
    });
  });
});

