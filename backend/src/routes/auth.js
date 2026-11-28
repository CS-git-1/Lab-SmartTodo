import { Router } from 'express';
import * as controller from '../controllers/authController.js';
import authenticate from '../middleware/authenticate.js';
import { forgotPasswordRateLimiter, loginRateLimiter, registerRateLimiter } from '../middleware/rateLimit.js';
import { asyncHandler } from '../utils/apiError.js';

const router = Router();
router.post('/register', registerRateLimiter, asyncHandler(controller.register));
router.post('/login', loginRateLimiter, asyncHandler(controller.login));
router.post('/logout', asyncHandler(controller.logout));
router.post('/forgot-password', forgotPasswordRateLimiter, asyncHandler(controller.forgotPassword));
router.post('/reset-password', asyncHandler(controller.completePasswordReset));
router.get('/me', authenticate, asyncHandler(controller.me));
router.put('/avatar', authenticate, asyncHandler(controller.updateAvatar));
router.put('/profile', authenticate, asyncHandler(controller.updateProfile));
router.put('/change-password', authenticate, asyncHandler(controller.changePassword));

export default router;
