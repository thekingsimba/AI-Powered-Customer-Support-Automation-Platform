/**
 * Validation Utilities
 * Input validation helpers using Joi
 */

import Joi from 'joi';
import { ValidationError } from './errors';

export const validateSchema = <T>(
  schema: Joi.ObjectSchema<T>,
  data: any
): T => {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const details = error.details.map((detail) => ({
      field: detail.path.join('.'),
      message: detail.message,
    }));

    throw new ValidationError('Validation failed', details);
  }

  return value;
};

// Common validation schemas
export const paginationSchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  sortBy: Joi.string().optional(),
  sortOrder: Joi.string().valid('ASC', 'DESC').default('DESC'),
});

export const idSchema = Joi.object({
  id: Joi.string().uuid().required(),
});

export const emailSchema = Joi.string().email().required();

export const passwordSchema = Joi.string()
  .min(8)
  .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
  .required()
  .messages({
    'string.pattern.base':
      'Password must contain at least one uppercase letter, one lowercase letter, one number and one special character',
  });

