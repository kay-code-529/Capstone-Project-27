import { Router } from 'express';
import { getSequelize } from '../config/database.js';

const router = Router();

async function getDatabaseStatus() {
  const connection = getSequelize();
  if (!connection) {
    return 'unavailable';
  }

  try {
    await connection.authenticate();
    return 'ok';
  } catch {
    return 'unavailable';
  }
}

router.get('/health', async (req, res, next) => {
  try {
    const database = await getDatabaseStatus();
    res.status(200).json({ status: 'ok', database });
  } catch (error) {
    next(error);
  }
});

export default router;
