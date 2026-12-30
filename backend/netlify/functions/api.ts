import serverless, { Handler } from 'serverless-http';
import app from '../../src/app';
import { connectDatabase } from '../../src/config/db';

const serverlessApp = serverless(app, {
  binary: [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/*',
    'application/octet-stream',
    'multipart/form-data'
  ]
});

export const handler: Handler = async (event, context) => {
  await connectDatabase();
  return serverlessApp(event, context);
};
