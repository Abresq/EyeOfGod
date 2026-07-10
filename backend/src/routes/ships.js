import { Router } from 'express';
import { shipsCache } from '../services/aishubClient.js';

export const shipsRouter = Router();

shipsRouter.get('/', (req, res) => {
  res.json(shipsCache.toPayload());
});
