// src/repositories/batallaBiblicaRepository.ts
import { prisma } from '../database/prismaClient';

export type NivelBiblico = 'FACIL' | 'MEDIA' | 'DIFICIL';

export class BatallaBiblicaRepository {
  /**
   * Devuelve una lista de preguntas por dificultad y (opcional) categoría.
   * Incluye opciones (sin exponer esCorrecta).
   */
  async obtenerPreguntas(dificultad?: NivelBiblico, categoria?: string) {
    return prisma.batallaPregunta.findMany({
      where: {
        activa: true,
        ...(dificultad ? { dificultad } : {}),
        ...(categoria ? { categoria } : {}),
      },
      select: {
        id: true,
        enunciado: true,
        dificultad: true,
        categoria: true,
        libro: true,
        capitulo: true,
        versoInicio: true,
        versoFin: true,
        explicacion: true,
        createdAt: true,
        updatedAt: true,
        opciones: { select: { id: true, texto: true, orden: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Devuelve conteo agrupado por dificultad.
   */
  async contarPorDificultad() {
    const [facil, media, dificil] = await Promise.all([
      prisma.batallaPregunta.count({ where: { dificultad: 'FACIL', activa: true } }),
      prisma.batallaPregunta.count({ where: { dificultad: 'MEDIA', activa: true } }),
      prisma.batallaPregunta.count({ where: { dificultad: 'DIFICIL', activa: true } }),
    ]);
    return { FACIL: facil, MEDIA: media, DIFICIL: dificil };
  }

  /**
   * Obtiene una pregunta aleatoria por nivel/categoría, excluyendo IDs ya usados.
   */
  async obtenerPreguntaAleatoria(params: {
    dificultad: NivelBiblico;
    categoria?: string;
    excluirIds?: string[];
  }) {
    const { dificultad, categoria, excluirIds = [] } = params;

    const where: any = {
      activa: true,
      dificultad,
      id: { notIn: excluirIds.length ? excluirIds : [''] },
    };
    if (categoria) where.categoria = categoria;

    const total = await prisma.batallaPregunta.count({ where });
    if (total === 0) return null;

    const skip = Math.floor(Math.random() * total);

    const pregunta = await prisma.batallaPregunta.findFirst({
      where,
      select: {
        id: true,
        enunciado: true,
        dificultad: true,
        categoria: true,
        libro: true,
        capitulo: true,
        versoInicio: true,
        versoFin: true,
        explicacion: true,
        createdAt: true,
        updatedAt: true,
        opciones: { select: { id: true, texto: true, orden: true } },
      },
      skip,
      take: 1,
    });

    if (pregunta) {
      pregunta.opciones = [...pregunta.opciones].sort(() => Math.random() - 0.5);
    }
    return pregunta;
  }

  /**
   * Valida si una opción es correcta.
   */
  async esRespuestaCorrecta(idOpcion: string): Promise<boolean> {
    const op = await prisma.batallaOpcion.findUnique({
      where: { id: idOpcion },
      select: { esCorrecta: true },
    });
    return !!op?.esCorrecta;
  }

  /**
   * Crea una pregunta con sus opciones en transacción.
   * Debe existir exactamente 1 opción correcta.
   */
  async crearPreguntaConOpciones(data: {
    enunciado: string;
    dificultad: NivelBiblico;
    categoria?: string;
    libro?: string;
    capitulo?: number;
    versoInicio?: number;
    versoFin?: number;
    explicacion?: string;
    opciones: Array<{ texto: string; esCorrecta?: boolean; orden?: number }>;
  }) {
    const correctas = data.opciones.filter(o => o.esCorrecta === true).length;
    if (correctas !== 1) throw new Error('Debe existir exactamente 1 opción correcta.');

    return prisma.$transaction(async (tx) => {
      const creada = await tx.batallaPregunta.create({
        data: {
          enunciado: data.enunciado,
          dificultad: data.dificultad,
          categoria: data.categoria,
          libro: data.libro,
          capitulo: data.capitulo,
          versoInicio: data.versoInicio,
          versoFin: data.versoFin,
          explicacion: data.explicacion,
          activa: true,
          opciones: {
            create: data.opciones.map(o => ({
              texto: o.texto,
              esCorrecta: !!o.esCorrecta,
              orden: o.orden ?? null,
            })),
          },
        },
        select: {
          id: true,
          enunciado: true,
          dificultad: true,
          categoria: true,
          libro: true,
          capitulo: true,
          versoInicio: true,
          versoFin: true,
          explicacion: true,
          createdAt: true,
          updatedAt: true,
          opciones: { select: { id: true, texto: true, orden: true } },
        },
      });
      return creada;
    });
  }

  /**
   * Desactiva (soft-delete) una pregunta.
   */
  async desactivarPregunta(id: string) {
    return prisma.batallaPregunta.update({
      where: { id },
      data: { activa: false },
    });
  }

  /**
   * Actualiza una pregunta y reemplaza opciones (opcional).
   */
  async actualizarPregunta(params: {
    id: string;
    enunciado?: string;
    dificultad?: NivelBiblico;
    categoria?: string;
    libro?: string;
    capitulo?: number;
    versoInicio?: number;
    versoFin?: number;
    explicacion?: string;
    activa?: boolean;
    opciones?: Array<{ texto: string; esCorrecta?: boolean; orden?: number }>;
  }) {
    const { id, opciones, ...resto } = params;

    return prisma.$transaction(async (tx) => {
      await tx.batallaPregunta.update({
        where: { id },
        data: { ...resto },
      });

      if (opciones) {
        const correctas = opciones.filter(o => o.esCorrecta === true).length;
        if (correctas !== 1) throw new Error('Debe existir exactamente 1 opción correcta.');

        await tx.batallaOpcion.deleteMany({ where: { preguntaId: id } });
        await tx.batallaOpcion.createMany({
          data: opciones.map(o => ({
            preguntaId: id,
            texto: o.texto,
            esCorrecta: !!o.esCorrecta,
            orden: o.orden ?? null,
          })),
        });
      }

      return tx.batallaPregunta.findUnique({
        where: { id },
        select: {
          id: true,
          enunciado: true,
          dificultad: true,
          categoria: true,
          libro: true,
          capitulo: true,
          versoInicio: true,
          versoFin: true,
          explicacion: true,
          createdAt: true,
          updatedAt: true,
          opciones: { select: { id: true, texto: true, orden: true } },
        },
      });
    });
  }

  /**
   * Obtiene una pregunta por ID con sus opciones.
   */
  async obtenerPorId(id: string) {
    return prisma.batallaPregunta.findUnique({
      where: { id },
      select: {
        id: true,
        enunciado: true,
        dificultad: true,
        categoria: true,
        libro: true,
        capitulo: true,
        versoInicio: true,
        versoFin: true,
        explicacion: true,
        createdAt: true,
        updatedAt: true,
        opciones: { select: { id: true, texto: true, orden: true } },
      },
    });
  }
}
