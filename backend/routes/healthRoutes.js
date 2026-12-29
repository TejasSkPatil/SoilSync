import { Router } from 'express';
import {
  getDatabaseHealth,
  getHealth,
  getMlHealth,
} from '../controllers/healthController.js';

const router = Router();

router.get('/', getHealth);
router.get('/database', getDatabaseHealth);
router.get('/ml', getMlHealth);

export default router;
