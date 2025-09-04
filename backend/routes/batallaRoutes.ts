// src/routes/batalla.routes.ts
import { Router } from 'express';
import { BatallaBiblicaController } from '../controllers/BatallaBiblica.Controller';
const router = Router();
const c = new BatallaBiblicaController();

router.get('/batalla', c.listar.bind(c));
router.get('/batalla/aleatoria', c.aleatoria.bind(c));
router.get('/batalla/contar', c.contar.bind(c));
router.post('/batalla/validar', c.validar.bind(c));
router.post('/batalla', c.crear.bind(c));
router.patch('/batalla/:id', c.actualizar.bind(c));
router.delete('/batalla/:id', c.desactivar.bind(c));

export default router;
