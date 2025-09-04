const { app, BrowserWindow } = require('electron');
// index.js
// export { PrismaClient } from '@prisma/client';
function createWindow() {
    const win = new BrowserWindow({
        width: 800, //Ancho
        height: 800, //Altura
        webPreferences: {
            nodeIntegration: true
        }
    });

    win.loadFile('frontend/paginas/index.html');
}

app.whenReady().then(createWindow);
