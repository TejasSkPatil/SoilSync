import { Router } from 'express';
import {
  getDatabaseHealth,
  getHealth,
  getLiveHealth,
  getMlHealth,
  getReadyHealth,
} from './health.controller.js';

const router = Router();

router.get('/', getHealth);
router.get('/live', getLiveHealth);
router.get('/ready', getReadyHealth);
router.get('/database', getDatabaseHealth);
router.get('/ml', getMlHealth);

export default router;
