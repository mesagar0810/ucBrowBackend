/**
 * Standard API Response Interface
 * Following industry best practices for REST API responses
 */

/**
 * Standard success response structure
 */
export interface ApiSuccessResponse<T = any> {
  success: true;
  statusCode: number;
  message: string;
  data: T;
  timestamp: string;
  path: string;
}

/**
 * Standard error response structure
 */
export interface ApiErrorResponse {
  success: false;
  statusCode: number;
  message: string;
  errorCode: string;
  errors?: ValidationError[] | any;
  timestamp: string;
  path: string;
  method?: string;
  stack?: string; // Only in development mode
}

/**
 * Validation error structure
 */
export interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

/**
 * Paginated response data structure
 * This is what services return
 */
export interface PaginatedData<T> {
  data: T[];
  total: number;
  page?: number;
  limit?: number;
}

/**
 * Pagination metadata for API response
 */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

/**
 * Standard paginated API response structure
 */
export interface ApiPaginatedResponse<T = any> {
  success: true;
  statusCode: number;
  message: string;
  data: T[];
  meta: PaginationMeta;
  timestamp: string;
  path: string;
}
