import { Router } from 'express';
import { authenticate, type AuthenticatedRequest } from '../middleware/auth.js';
import { UserModel } from '../models/User.js';

const router = Router();

router.get('/', authenticate, async (req: AuthenticatedRequest, res) => {
  if (!req.auth) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const user = await UserModel.findOne({ _id: req.auth.userId });
  if (!user) {
    return res.status(404).json({ message: 'Not found' });
  }
  return res.json(user);
});

export default router;
