import { prisma } from '../database/prismaClient';  


export class ahoracadoRepository {
    
    async obtenerIdJuego(): Promise<string | null> {
       const juego = await prisma.juego.findFirst({
           where: {
               nombre: 'Ahorcado'
           },
           select: {
               id: true
           }
       });
       return juego?.id  ?? null;
    }
    async obtenerPreguntasPorJuego(juegoId: string){
        return prisma.pregunta.findMany({
            where: {
                juegoId
            },
            select: {
                id: true,
                pregunta: true,
                respuesta: true
            },
        });
    };
    
};