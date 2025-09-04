import { Router } from 'express';
import { ahorcadoController } from '../controllers/ahoracadoController';

const router = Router();
const controller = new ahorcadoController();

router.get('/ahorcado', (req, res) => controller.listar(req, res));

export default router;