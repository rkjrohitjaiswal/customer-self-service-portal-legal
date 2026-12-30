import mongoose from 'mongoose';

const BUCKET_NAME = 'legalDocuments';

export function getGridFSBucket(): mongoose.mongo.GridFSBucket {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error('Database connection is not initialized.');
  }
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET_NAME });
}

export async function uploadBufferToGridFS(
  buffer: Buffer,
  filename: string,
  contentType: string,
  metadata: Record<string, string>
): Promise<string> {
  const bucket = getGridFSBucket();
  return new Promise((resolve, reject) => {
    const uploadStream = bucket.openUploadStream(filename, {
      contentType,
      metadata
    });
    uploadStream.on('error', reject);
    uploadStream.on('finish', () => {
      resolve(uploadStream.id.toString());
    });
    uploadStream.end(buffer);
  });
}

export function openGridFSDownloadStream(
  fileId: string
): mongoose.mongo.GridFSBucketReadStream {
  const bucket = getGridFSBucket();
  return bucket.openDownloadStream(new mongoose.Types.ObjectId(fileId));
}
