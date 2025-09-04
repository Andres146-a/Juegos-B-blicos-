import {Request, Response} from 'express';
import { ahoracadoService } from '../services/AhorcadoService';


export class ahorcadoController {
  private service = new ahoracadoService();

  async listar(req: Request, res: Response){
    try{
      const preguntas = await this.service.listarPreguntas();
      res.status(200).json(preguntas);
      return;
    } catch (error) {
      res.status(500).json({ error: 'Error al listar las preguntas de Ahorcado' });
      return;
    }
  }
};