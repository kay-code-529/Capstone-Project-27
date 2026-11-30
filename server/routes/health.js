import { Router } from 'express';
import { getDatabaseStatus } from '../config/database.js';

const router = Router();

router.get('/health', async (req, res, next) => {
  try {
    const database = await getDatabaseStatus();
    res.status(200).json({ status: 'ok', database });
  } catch (error) {
    next(error);
  }
});

export default router;
