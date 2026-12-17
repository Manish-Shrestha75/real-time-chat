import { Response, Router } from 'express';
import { AuthRequest, protect } from '../middleware/auth';
import { Message } from '../models/Message';
import { getStats } from '../socket';

const router = Router();

router.use(protect);

// Fetching saved chat history from MongoDB
router.get('/messages', async (_req: AuthRequest, res: Response): Promise<void> => {
  const messages = await Message.find().sort({ createdAt: 1 }).limit(100);
  res.json(messages);
});

// this shows total chat counts and total users
router.get('/stats', async (_req: AuthRequest, res: Response): Promise<void> => {
  const stats = await getStats();
  res.json(stats);
});

export default router;
