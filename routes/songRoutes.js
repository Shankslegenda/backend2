import { Router } from 'express';
import * as controller from '../controllers/songController.js';
import { validateSong } from '../middleware/validate.js';
const router = Router();
router.route('/').get(controller.list).post(validateSong, controller.create).all((req, res) => res.set('Allow', 'GET, POST').status(405).json({ error: 'Method Not Allowed', requestId: req.id }));
router.route('/:id').get(controller.get).put(validateSong, controller.update).patch(validateSong, controller.update).delete(controller.remove).all((req, res) => res.set('Allow', 'GET, PUT, PATCH, DELETE').status(405).json({ error: 'Method Not Allowed', requestId: req.id }));
export default router;
