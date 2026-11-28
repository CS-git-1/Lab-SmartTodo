import { Router } from 'express';
import * as controller from '../controllers/projectController.js';
import { asyncHandler } from '../utils/apiError.js';

const router = Router();
router.get('/', asyncHandler(controller.list));
router.post('/', asyncHandler(controller.create));
router.patch('/:projectId', asyncHandler(controller.update));
router.delete('/:projectId', asyncHandler(controller.remove));

export default router;
