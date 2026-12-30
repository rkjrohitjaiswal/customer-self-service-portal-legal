import { Request, Response, NextFunction } from 'express';
import { MulterError } from 'multer';
import { ZodError } from 'zod';

export class AppError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      message: 'Validation failed.',
      errors: err.errors.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message
      }))
    });
    return;
  }

  if (err instanceof MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'File exceeds the maximum allowed size of 5 MB.'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'A maximum of 5 supporting documents is allowed per request.'
          : err.message;
    res.status(400).json({ message: msg });
    return;
  }

  if (err instanceof Error && err.message.startsWith('Unsupported file type')) {
    res.status(400).json({ message: err.message });
    return;
  }

  res.status(500).json({ message: 'An unexpected internal error occurred.' });
}
