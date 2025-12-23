/**
 * Standardized API Response Utilities
 * Consistent response format across all endpoints
 */

import { Response } from 'express';
import { IApiResponse, IPaginatedResponse } from '../types';

export class ApiResponse {
  static success<T>(
    res: Response,
    data: T,
    message?: string,
    statusCode: number = 200
  ): Response {
    const response: IApiResponse<T> = {
      success: true,
      data,
      message,
      timestamp: new Date(),
    };

    return res.status(statusCode).json(response);
  }

  static error(
    res: Response,
    message: string,
    statusCode: number = 500,
    code: string = 'ERROR',
    details?: any
  ): Response {
    const response: IApiResponse = {
      success: false,
      message,
      error: {
        code,
        message,
        details,
      },
      timestamp: new Date(),
    };

    return res.status(statusCode).json(response);
  }

  static paginated<T>(
    res: Response,
    data: T[],
    page: number,
    limit: number,
    total: number,
    message?: string
  ): Response {
    const paginatedResponse: IPaginatedResponse<T> = {
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return ApiResponse.success(res, paginatedResponse, message);
  }

  static created<T>(res: Response, data: T, message?: string): Response {
    return ApiResponse.success(res, data, message, 201);
  }

  static noContent(res: Response): Response {
    return res.status(204).send();
  }
}

