import { Router } from 'express';
import { flightsCache } from '../services/openskyClient.js';

export const flightsRouter = Router();

flightsRouter.get('/', (req, res) => {
  res.json(flightsCache.toPayload());
});
