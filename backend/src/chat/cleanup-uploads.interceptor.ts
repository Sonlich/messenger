import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { catchError, Observable } from 'rxjs';
import { removeStoredFiles } from './storage.js';

@Injectable()
export class CleanupUploadsInterceptor implements NestInterceptor {
  intercept(ctx: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = ctx.switchToHttp().getRequest<Request>();

    return next.handle().pipe(
      catchError(async (error: unknown) => {
        const files =
          (request.files as Express.Multer.File[] | undefined) ?? [];
        await removeStoredFiles(files.map((file) => file.filename));
        throw error;
      }),
    );
  }
}
