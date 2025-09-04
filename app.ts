import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";

import ahoracadoRoutes from "../Proyecto-Juegos-Biblicos/backend/routes/ahoracadoRoutes";
import  batallaBiblica  from "../Proyecto-Juegos-Biblicos/backend/routes/batallaRoutes";
dotenv.config();

// Crear la aplicación de Express
const app = express();


// Middleware de CORS (para permitir solicitudes desde el frontend)
app.use(cors());

// Middleware para procesar JSON y datos
app.use(express.json());

app.use('/api/ahorcado', ahoracadoRoutes);
app.use('/api/batalla', batallaBiblica); // Rutas del juego Batalla Bíblica

app.use(express.static(__dirname + "/frontend"));
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error("Error en la API:", err.message);
    res.status(500).json({ message: "Error interno del servidor" });
});

// Exportar `app` para que pueda ser usado en pruebas
export default app;
app.get("/", (req: Request, res: Response) => {
    res.sendFile(__dirname + "/frontend/paginas/index.html");
  });
// Si este archivo se ejecuta directamente, levanta el servidor
if (require.main === module) {
    const PORT = process.env.PORT || 3000;
    app.listen(PORT, () => {
        console.log(`✅ Servidor corriendo en http://localhost:${PORT}`);
    });

}