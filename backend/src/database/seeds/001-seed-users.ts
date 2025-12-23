/**
 * Seed: Create Initial Users
 */

import bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { QueryInterface } from 'sequelize';
import { UserRole } from '../../types';

export async function up(queryInterface: QueryInterface): Promise<void> {
  const passwordHash = await bcrypt.hash('Password123!', 10);

  await queryInterface.bulkInsert('users', [
    {
      id: uuidv4(),
      email: 'admin@aisupport.com',
      password_hash: passwordHash,
      first_name: 'Admin',
      last_name: 'User',
      role: UserRole.ADMIN,
      is_active: true,
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: uuidv4(),
      email: 'agent1@aisupport.com',
      password_hash: passwordHash,
      first_name: 'Sarah',
      last_name: 'Johnson',
      role: UserRole.AGENT,
      is_active: true,
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: uuidv4(),
      email: 'agent2@aisupport.com',
      password_hash: passwordHash,
      first_name: 'Michael',
      last_name: 'Chen',
      role: UserRole.AGENT,
      is_active: true,
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      id: uuidv4(),
      email: 'customer@example.com',
      password_hash: passwordHash,
      first_name: 'John',
      last_name: 'Doe',
      role: UserRole.CUSTOMER,
      is_active: true,
      email_verified_at: new Date(),
      created_at: new Date(),
      updated_at: new Date(),
    },
  ]);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.bulkDelete('users', {});
}

