import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { wrap } from '@mikro-orm/core';
import {
  ApiSuccessResponse,
  ApiPaginatedResponse,
  PaginatedData,
  PaginationMeta,
} from '../interfaces/api-response.interface';

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, ApiSuccessResponse<T> | ApiPaginatedResponse<T>>
{
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiSuccessResponse<T> | ApiPaginatedResponse<T>> {
    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        // Get status code from response
        const statusCode = response.statusCode || 200;

        // Check if this is a paginated response
        const isPaginated = this.isPaginatedData(data);

        // Serialize MikroORM entities to plain objects
        let serializedData = data;
        if (data && typeof data === 'object') {
          if (isPaginated) {
            // Handle pagination data serialization
            const paginatedData = data as PaginatedData<any>;
            serializedData = {
              ...paginatedData,
              data: this.serializeArray(paginatedData.data),
            };
          } else if (Array.isArray(data)) {
            serializedData = this.serializeArray(data);
          } else if (data.constructor.name !== 'Object') {
            serializedData = this.serializeEntity(data);
          }
        }

        // Determine default message based on HTTP method and status code
        let defaultMessage = 'Success';
        if (request.method === 'POST' && statusCode === 201) {
          defaultMessage = 'Resource created successfully';
        } else if (request.method === 'PUT' || request.method === 'PATCH') {
          defaultMessage = 'Resource updated successfully';
        } else if (request.method === 'DELETE') {
          defaultMessage = 'Resource deleted successfully';
        } else if (request.method === 'GET') {
          defaultMessage = 'Data retrieved successfully';
        }

        // Check if data already has a message (for custom responses)
        const message =
          data && typeof data === 'object' && 'message' in data
            ? data.message
            : defaultMessage;

        // Remove message from data if it exists
        if (data && typeof data === 'object' && 'message' in data) {
          const { message: _, ...rest } = data;
          serializedData = rest;
        }

        // Build response based on whether it's paginated or not
        if (isPaginated) {
          const paginatedData = serializedData as PaginatedData<any>;
          const page = paginatedData.page || this.extractPageFromQuery(request);
          const limit =
            paginatedData.limit || this.extractLimitFromQuery(request);
          const meta = this.buildPaginationMeta(
            paginatedData.total,
            page,
            limit,
          );

          return {
            success: true,
            statusCode,
            message,
            data: paginatedData.data,
            meta,
            timestamp: new Date().toISOString(),
            path: request.url,
          } as ApiPaginatedResponse<T>;
        }

        // Return standardized success response
        return {
          success: true,
          statusCode,
          message,
          data: serializedData,
          timestamp: new Date().toISOString(),
          path: request.url,
        } as ApiSuccessResponse<T>;
      }),
    );
  }

  /**
   * Check if data is a paginated response
   */
  private isPaginatedData(data: any): boolean {
    return (
      data &&
      typeof data === 'object' &&
      'data' in data &&
      'total' in data &&
      Array.isArray(data.data)
    );
  }

  /**
   * Serialize an array of entities
   */
  private serializeArray(array: any[]): any[] {
    return array.map((item) => {
      if (
        item &&
        typeof item === 'object' &&
        item.constructor.name !== 'Object'
      ) {
        return this.serializeEntity(item);
      }
      return item;
    });
  }

  /**
   * Serialize a single entity
   */
  private serializeEntity(entity: any): any {
    try {
      const wrapped = wrap(entity);
      if (wrapped && typeof wrapped.toJSON === 'function') {
        return wrapped.toJSON();
      }
    } catch {
      // Not a MikroORM entity, return as is
    }
    return entity;
  }

  /**
   * Extract page number from query parameters
   */
  private extractPageFromQuery(request: any): number {
    const page = parseInt(request.query?.page || '1', 10);
    return isNaN(page) || page < 1 ? 1 : page;
  }

  /**
   * Extract limit from query parameters
   */
  private extractLimitFromQuery(request: any): number {
    const limit = parseInt(request.query?.limit || '10', 10);
    return isNaN(limit) || limit < 1 ? 10 : limit;
  }

  /**
   * Build pagination metadata
   */
  private buildPaginationMeta(
    total: number,
    page: number,
    limit: number,
  ): PaginationMeta {
    const totalPages = Math.ceil(total / limit);

    return {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }
}
