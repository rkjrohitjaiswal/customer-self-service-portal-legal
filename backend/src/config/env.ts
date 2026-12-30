import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

function resolveRootEnvPath(): string | undefined {
  const candidates = [
    path.resolve(__dirname, '../../../.env'),
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../.env')
  ];
  return candidates.find((candidate) => fs.existsSync(candidate));
}

const rootEnvPath = resolveRootEnvPath();
if (rootEnvPath) {
  dotenv.config({ path: rootEnvPath });
} else {
  dotenv.config();
}

const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production') {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be set in production.');
  }
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production.');
  }
}

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/legal_portal',
  jwtSecret: process.env.JWT_SECRET || 'dev-only-change-in-production-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  maxFileSizeBytes: Number(process.env.MAX_FILE_SIZE_MB || 5) * 1024 * 1024
};
