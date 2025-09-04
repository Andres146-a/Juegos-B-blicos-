// src/controllers/batallaBiblicaController.ts
import { Request, Response } from 'express';
import { BatallaBiblicaService } from '../services/batallaService';
import { NivelBiblico } from '../repositories/batallaRepository';
export class BatallaBiblicaController {
  private service = new BatallaBiblicaService();

  /**
   * GET /batalla
   * Query: ?dificultad=FACIL|MEDIA|DIFICIL&categoria=NT|AT|...
   */
  async listar(req: Request, res: Response) {
    try {
      const dificultad = req.query.dificultad as NivelBiblico | undefined;
      const categoria = req.query.categoria as string | undefined;

      if (dificultad && !['FACIL', 'MEDIA', 'DIFICIL'].includes(dificultad)) {
        return res.status(400).json({ error: 'dificultad inválida' });
      }

      const preguntas = await this.service.listarPreguntas({ dificultad, categoria });
      return res.status(200).json(preguntas);
    } catch (error) {
      console.error('listar/batalla:', error);
      return res.status(500).json({ error: 'Error al listar preguntas de Batalla Bíblica' });
    }
  }

  /**
   * GET /batalla/aleatoria
   * Query: ?dificultad=FACIL|MEDIA|DIFICIL&categoria=...&usedIds=id1,id2,id3
   */
  async aleatoria(req: Request, res: Response) {
    try {
      const dificultad = req.query.dificultad as NivelBiblico;
      const categoria = req.query.categoria as string | undefined;
      const usedIds = (req.query.usedIds as string | undefined)
        ?.split(',')
        .map(s => s.trim())
        .filter(Boolean);

      if (!dificultad || !['FACIL', 'MEDIA', 'DIFICIL'].includes(dificultad)) {
        return res.status(400).json({ error: 'dificultad es requerida y debe ser FACIL|MEDIA|DIFICIL' });
      }

      const pregunta = await this.service.obtenerPreguntaAleatoria({ dificultad, categoria, usedIds });
      return res.status(200).json(pregunta); // puede ser null si no hay
    } catch (error) {
      console.error('aleatoria/batalla:', error);
      return res.status(500).json({ error: 'Error al obtener pregunta aleatoria' });
    }
  }

  /**
   * POST /batalla/validar
   * Body: { opcionId: string }
   */
  async validar(req: Request, res: Response) {
    try {
      const { opcionId } = req.body as { opcionId?: string };
      if (!opcionId) return res.status(400).json({ error: 'opcionId es requerido' });

      const result = await this.service.validarRespuesta(opcionId);
      return res.status(200).json(result); // { correcta: boolean }
    } catch (error) {
      console.error('validar/batalla:', error);
      return res.status(500).json({ error: 'Error al validar respuesta' });
    }
  }

  /**
   * POST /batalla
   * Body: {
   *   enunciado: string,
   *   dificultad: 'FACIL'|'MEDIA'|'DIFICIL',
   *   categoria?: string, libro?: string, capitulo?: number, versoInicio?: number, versoFin?: number,
   *   explicacion?: string,
   *   opciones: [{ texto: string, esCorrecta?: boolean, orden?: number }, ...]  // exactamente 1 correcta
   * }
   */
  async crear(req: Request, res: Response) {
    try {
      const body = req.body as any;

      if (!body?.enunciado || !body?.dificultad || !Array.isArray(body?.opciones) || body.opciones.length < 2) {
        return res.status(400).json({ error: 'enunciado, dificultad y al menos 2 opciones son requeridos' });
      }
      if (!['FACIL', 'MEDIA', 'DIFICIL'].includes(body.dificultad)) {
        return res.status(400).json({ error: 'dificultad inválida' });
      }

      const creada = await this.service.crearPregunta(body);
      return res.status(201).json(creada);
    } catch (error: any) {
      console.error('crear/batalla:', error);
      const msg = error?.message?.includes('exactamente 1 opción correcta')
        ? error.message
        : 'Error al crear la pregunta';
      return res.status(400).json({ error: msg });
    }
  }

  /**
   * PATCH /batalla/:id
   * Body: (campos opcionales) enunciado, dificultad, categoria, libro, capitulo, versoInicio, versoFin, explicacion, activa, opciones? (reemplaza todas)
   */
  async actualizar(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ error: 'id requerido' });

      const body = req.body as any;
      if (body?.dificultad && !['FACIL', 'MEDIA', 'DIFICIL'].includes(body.dificultad)) {
        return res.status(400).json({ error: 'dificultad inválida' });
      }

      const actualizada = await this.service.actualizarPregunta({ id, ...body });
      return res.status(200).json(actualizada);
    } catch (error: any) {
      console.error('actualizar/batalla:', error);
      const msg = error?.message?.includes('exactamente 1 opción correcta')
        ? error.message
        : 'Error al actualizar la pregunta';
      return res.status(400).json({ error: msg });
    }
  }

  /**
   * DELETE /batalla/:id
   * (soft-delete -> activa=false)
   */
  async desactivar(req: Request, res: Response) {
    try {
      const { id } = req.params;
      if (!id) return res.status(400).json({ error: 'id requerido' });

      const r = await this.service.desactivarPregunta(id);
      return res.status(200).json({ ok: true, id: r.id, activa: r.activa });
    } catch (error) {
      console.error('desactivar/batalla:', error);
      return res.status(500).json({ error: 'Error al desactivar la pregunta' });
    }
  }

  /**
   * GET /batalla/contar
   * Resumen por dificultad
   */
  async contar(req: Request, res: Response) {
    try {
      const data = await this.service.contarPorDificultad();
      return res.status(200).json(data);
    } catch (error) {
      console.error('contar/batalla:', error);
      return res.status(500).json({ error: 'Error al obtener conteo por dificultad' });
    }
  }
}
