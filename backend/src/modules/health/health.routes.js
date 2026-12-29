import { Router } from 'express';
import {
  getDatabaseHealth,
  getHealth,
  getMlHealth,
} from './health.controller.js';

const router = Router();

router.get('/', getHealth);
router.get('/database', getDatabaseHealth);
router.get('/ml', getMlHealth);

export default router;
