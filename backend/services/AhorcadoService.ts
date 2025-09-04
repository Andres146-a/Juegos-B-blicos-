import { ahoracadoRepository } from '../repositories/ahoracadoRepository';    

export class ahoracadoService {

    private repository = new ahoracadoRepository();

    async listarPreguntas() {
        const juegoId = await this.repository.obtenerIdJuego();

        if (!juegoId){
            throw new Error('No se encontró la pregunta de Ahorcado');
        }

        const preguntas = await this.repository.obtenerPreguntasPorJuego(juegoId.toString());
        return preguntas;
    }
};