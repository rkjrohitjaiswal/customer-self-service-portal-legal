import { Router } from 'express';
import {
  listRequests,
  createRequest,
  getRequestById,
  updateRequestStatus,
  downloadRequestDocument
} from '../controllers/requestController';
import { authenticate, requireRole } from '../middleware/auth';
import { uploadDocuments } from '../middleware/upload';

const router = Router();

router.use(authenticate);

router.get('/', listRequests);
router.post('/', uploadDocuments.array('documents', 5), createRequest);
router.get('/:id', getRequestById);
router.get('/:id/documents/:fileName', downloadRequestDocument);
router.patch('/:id/status', requireRole('attorney', 'admin'), updateRequestStatus);

export default router;
