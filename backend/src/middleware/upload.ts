import multer from 'multer';
import { env } from '../config/env';

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
  'text/plain'
]);

// Respect Netlify Functions 6 MB synchronous payload limit
const SERVERLESS_SAFE_MAX_BYTES = Math.min(env.maxFileSizeBytes, 5 * 1024 * 1024);

export const uploadDocuments = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: SERVERLESS_SAFE_MAX_BYTES,
    files: 5
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      cb(
        new Error(
          'Unsupported file type. Allowed formats: PDF, DOC, DOCX, PNG, JPG, TXT.'
        )
      );
      return;
    }
    cb(null, true);
  }
});
