import { BatallaBiblicaRepository, NivelBiblico } from "../repositories/batallaRepository";


type Id = string;

// DTO que expones al frontend
export type BatallaOpcionDTO = {
  id: string;
  texto: string;
  orden?: number; // nunca null
};

export type BatallaPreguntaDTO = {
  id: string;
  enunciado: string;
  dificultad: NivelBiblico;
  categoria?: string | null;
  libro?: string | null;
  capitulo?: number | null;
  versoInicio?: number | null;
  versoFin?: number | null;
  explicacion?: string | null;
  createdAt: Date;
  updatedAt: Date;
  opciones: BatallaOpcionDTO[];
};

export class BatallaBiblicaService {
  private repo = new BatallaBiblicaRepository();

  /** Lista preguntas por dificultad/categoría (incluye opciones). */
  async listarPreguntas(params?: { dificultad?: NivelBiblico; categoria?: string }): Promise<BatallaPreguntaDTO[]> {
    const preguntas = await this.repo.obtenerPreguntas(params?.dificultad, params?.categoria);
    return preguntas.map(this.normalizeOrden);
  }

  /**
   * Devuelve una pregunta aleatoria por nivel (y opcional categoría),
   * evitando repetir IDs ya usados en la partida.
   */
  async obtenerPreguntaAleatoria(params: {
    dificultad: NivelBiblico;
    categoria?: string;
    usedIds?: Id[];
  }): Promise<BatallaPreguntaDTO | null> {
    const pregunta = await this.repo.obtenerPreguntaAleatoria({
      dificultad: params.dificultad,
      categoria: params.categoria,
      excluirIds: params.usedIds ?? [],
    });
    if (!pregunta) return null;
    return this.normalizeOrden(pregunta);
  }

  /** Valida si la opción elegida es correcta. */
  async validarRespuesta(opcionId: Id) {
    const correcta = await this.repo.esRespuestaCorrecta(opcionId);
    return { correcta };
  }

  /** Crea una nueva pregunta con opciones (exactamente 1 correcta). */
  async crearPregunta(data: {
    enunciado: string;
    dificultad: NivelBiblico;
    categoria?: string;
    libro?: string;
    capitulo?: number;
    versoInicio?: number;
    versoFin?: number;
    explicacion?: string;
    opciones: Array<{ texto: string; esCorrecta?: boolean; orden?: number }>;
  }): Promise<BatallaPreguntaDTO> {
    const creada = await this.repo.crearPreguntaConOpciones(data);
    return this.normalizeOrden(creada);
  }

  /** Desactiva una pregunta (soft delete). */
  async desactivarPregunta(id: Id) {
    return this.repo.desactivarPregunta(id);
  }

  /** Actualiza una pregunta y, opcionalmente, reemplaza opciones. */
  async actualizarPregunta(params: {
    id: Id;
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
  }): Promise<BatallaPreguntaDTO> {
    const actualizada = await this.repo.actualizarPregunta(params);
    return this.normalizeOrden(actualizada!);
  }

  /** Resumen de cuántas activas hay por dificultad. */
  async contarPorDificultad() {
    return this.repo.contarPorDificultad();
  }

  /* ---------- Helpers ---------- */

  /** Convierte orden: number|null → number|undefined para DTO limpio. */
  private normalizeOrden<T extends {
    id: string;
    enunciado: string;
    dificultad: NivelBiblico;
    categoria?: string | null;
    libro?: string | null;
    capitulo?: number | null;
    versoInicio?: number | null;
    versoFin?: number | null;
    explicacion?: string | null;
    createdAt: Date;
    updatedAt: Date;
    opciones: Array<{ id: string; texto: string; orden: number | null }>;
  }>(p: T): BatallaPreguntaDTO {
    return {
      ...p,
      opciones: p.opciones.map(o => ({
        id: o.id,
        texto: o.texto,
        ...(o.orden != null ? { orden: o.orden } : {}), // si es null, no lo incluimos
      })),
    };
  }
}