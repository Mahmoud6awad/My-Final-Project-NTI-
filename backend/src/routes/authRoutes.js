import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { changePassword, login, me } from '../controllers/authController.js';
import { requireManager } from '../middleware/auth.js';
import { asyncRoute } from '../middleware/errors.js';

const router = Router();
const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false
});

router.post('/login', asyncRoute(login));
router.get('/me', requireManager, asyncRoute(me));
router.post('/change-password', requireManager, passwordChangeLimiter, asyncRoute(changePassword));
export default router;
