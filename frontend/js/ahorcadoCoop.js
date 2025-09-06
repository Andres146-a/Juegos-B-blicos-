
let preguntasYRespuestas = []
let respuesta = [];
let preguntas = [];
let preguntasAleatorias = [];
let respuestas = [];
let indiceActual = 0;
let palabraAdivinada = [];
let palabraCorrecta = "";
let palabraMostrada = [];
let errores = 0;
let ladoActual = "izquierda"; 
let grupos = [];
let grupoActualIndex = 0;
let segundosSeleccionados = 0;
let intervaloTiempo = null;
let tiempoBasePorGrupo = 30;
let respuestaCorrecta = "";
let falloTodoNada = false;
let juegoYaIniciado = false; 
const rondasTotales = "coop_rondas_ganadas_V1";
document.addEventListener("DOMContentLoaded", () => {
  solicitarPalabra();
  iniciarJuego();
  creacionGrupos();
  todooNada();

  document.getElementById('contenedorReintento').style.display = 'none';

  document.getElementById('btnReiniciarModalCoop').addEventListener('click', () => {
    document.getElementById('modalFinalGanadorCoop').style.display = 'none';
    reiniciarSoloJuego();
  });

  document.getElementById('btnReiniciarModalCoopTotal').addEventListener('click', () => {
    document.getElementById('modalFinalGanadorCoop').style.display = 'none';
    reiniciarJuego();
  });

  document.getElementById('btnSalirCoop').addEventListener('click', () => {
    window.location.href = "index.html";  
  });

  document.getElementById("btnVerTabla").addEventListener("click", mostrarTablaPosiciones);
  document.getElementById("btnCerrarTabla").addEventListener("click", () => {
    document.getElementById("modalTablaPosiciones").style.display = "none";
  });
});

const tiempoRestante = () => {
  const barra = document.getElementById('barraTiempo');
  const contenedor = document.getElementById('tiemporestanteCoop');

  clearInterval(intervaloTiempo);
  segundosSeleccionados = tiempoBasePorGrupo;

  const ocultarpregunta = document.getElementById('tituloCoop');
  const ocultarrespuesta = document.getElementById('tituloRespuestaCoop');
  if (ocultarpregunta) ocultarpregunta.style.display = 'block';
  if (ocultarrespuesta) ocultarrespuesta.style.display = 'block';

  console.log("Tiempo seleccionado:", segundosSeleccionados);
  if (contenedor) contenedor.textContent = `Tiempo restante: ${segundosSeleccionados} segundos`;
  if (barra) barra.style.width = '100%';

  intervaloTiempo = setInterval(() => {
    segundosSeleccionados--;
    if (contenedor) contenedor.textContent = `Tiempo restante: ${segundosSeleccionados} segundos`;

    if (barra && tiempoBasePorGrupo > 0) {
      const porcentaje = Math.max(0, Math.min(100, (segundosSeleccionados / tiempoBasePorGrupo) * 100));
      barra.style.width = `${porcentaje}%`;
    }


    if (segundosSeleccionados <= 5 && segundosSeleccionados > 0) {
      SFX.play('tick');
    }

    if (segundosSeleccionados === 0) {
      clearInterval(intervaloTiempo);
      grupos[grupoActualIndex].errores++;
      mostrarModalCambioTurno("tiempo");
    }
  }, 4000); // 
};

const iniciarJuego = () =>{
  console.log("juegoYaIniciado: ", juegoYaIniciado);
  

  document.getElementById('btnIniciarCoop').addEventListener('click', () => {

  if (juegoYaIniciado === true){
    return;
  }
  juegoYaIniciado = true;

  let presentarLetras = document.getElementById('sectionLetrasCoop');
  presentarLetras.style.display = 'block';
  let presentarTodoNada = document.getElementById('todonadaTexto');
  presentarTodoNada.style.display = 'block';

  const inputSegundos = document.getElementById('segundosCoop');
  tiempoBasePorGrupo = parseInt(inputSegundos.value) || 30;
  document.getElementById('modalInicioJuegoCoop').style.display = 'flex';
    contador();
    siguientePregunta();
    generarPreguntaAleatoria();
    tiempoRestante ();
  document.getElementById('cronometroJuegoCoop').style.display = 'none';
  document.getElementById('tiempoInicioJuegoCoop').style.display = 'block';
  
  })
};


const reiniciarJuego = () => {
  juegoYaIniciado = true;
  errores = 0;
  indiceActual = 0;
  juegoYaIniciado = false;
  
 

  document.getElementById('cronometroJuegoCoop').style.display = 'block';
  document.getElementById('tiempoInicioJuegoCoop').style.display = 'none';
  document.querySelectorAll('.parte').forEach(parte => {
    parte.style.display = 'none';
  });
  document.querySelectorAll('.letra-boton').forEach(boton => {
  boton.classList.remove('letra-usada');
  
  setTimeout(() => { location.reload();}, 100)
 clearInterval(intervaloTiempo);
document.getElementById('tiemporestanteCoop').textContent = "";
    todooNada();
});

  const mensajeFinal = document.getElementById('mensajeFinalCoop'); //por revisar
  mensajeFinal.classList.remove('animate__bounceIn');
  mensajeFinal.style.display = 'none';

  document.getElementById('contenedorReintento').style.display = 'none';

  solicitarPalabra();
};

//Funcion para solicitar la palabra a adivinar (se usa fetch)
const solicitarPalabra = async() => {
    
    try{
        const respuesta = await fetch("http://localhost:3000/api/ahorcado/ahorcado");

       

        const data = await respuesta.json();
        const idPregunta = data[0].id;
        preguntasYRespuestas = data;
         if (!data || data.length === 0) {
          console.error("No hay datos recibidos del backend");
          return;
        }
        preguntas = data.map(p => p.pregunta);
        respuestas = data.map(r => r.respuesta.toUpperCase());
        indiceActual = 0;
    
         
    }catch(error){
        console.log(error);
    }
};
const mostrarPregunta = (pregunta) => {
  const titulo = document.getElementById("tituloCoop");
  titulo.textContent = pregunta;
};
const mostrarRespuesta = (respuesta) => {
  if (!respuesta) {
    return;
  }
  palabraCorrecta = respuesta;
  palabraMostrada = palabraCorrecta.split('').map(caracter => {
  return caracter === ' ' ? ' ' : '_';
});


  actualizarPalabraMostrada();
};
const actualizarPalabraMostrada = () => {
  const titulo = document.getElementById("tituloRespuestaCoop");
  titulo.innerHTML = palabraMostrada.map(char => {
  return char === ' ' ? '&nbsp;&nbsp;' : `<span style="border-bottom: 2px solid white; padding: 0 5px;">${char}</span>`;
}).join('');

};
const siguientePregunta = () => {
  if (indiceActual >= preguntas.length) {
    detenerTemporizador();
    console.log("Has completado todas las preguntas");
    mostrarGanadorFinal();
    return;
  } else if (indiceActual === 0){
    console.log("Aqui puede haber un error");
  }

  const preguntaActual = preguntas[indiceActual];
  const respuestaActual = respuestas[indiceActual];

  palabraAdivinada = [];

  presentarLetras((letra) => {
    let letraCorrecta = false;
    const partes = document.querySelectorAll('#JuegoCooperativo .parte');
    const maxErrores = partes.length;

    // Revelar letras correctas
    for (let i = 0; i < palabraCorrecta.length; i++) {
      if (palabraCorrecta[i] === letra && palabraMostrada[i] === '_') {
        palabraMostrada[i] = letra;
        letraCorrecta = true;

   //Aumento de tiempo por letra correcta
        segundosSeleccionados += 2;


        const cron = document.getElementById('tiemporestanteCoop');
        if (cron) cron.textContent = `Tiempo restante: ${segundosSeleccionados} segundos`;

        // Actualiza barra si existe
        const barra = document.getElementById('barraTiempo');
        if (barra && tiempoBasePorGrupo > 0) {
          const porcentaje = Math.max(0, Math.min(100, (segundosSeleccionados / tiempoBasePorGrupo) * 100));
          barra.style.width = `${porcentaje}%`;
        }

        break; // salimos tras primer hit
      }
    }

    // Si el jugador venía de fallar todo o nada, muestra la animación (sin duplicar sonidos)
    if (falloTodoNada === true) {
      animacionPerder();
    }

    if (!letraCorrecta) {
      errores++;
      SFX.play('bad'); // ⚡ sonido corto por fallo de letra

      if (errores <= maxErrores) {
        animacionPerder();
        partes[errores - 1].style.display = 'block';
      }

      if (errores === maxErrores) {
        grupos[grupoActualIndex].errores++;
        clearInterval(intervaloTiempo);
        mostrarModalCambioTurno("errores");
      }
    } else {
      // ✅ letra correcta → sonido “ok”
      SFX.play('ok');
    }

    actualizarPalabraMostrada();

    // ¿Completó toda la palabra?
    if (!palabraMostrada.includes("_")) {
      animacionGanar();
      grupos[grupoActualIndex].puntos++;
      indiceActual++;

      // Avanza a siguiente palabra o final
      if (indiceActual >= preguntas.length) {
        mostrarGanadorFinal();
        clearInterval(intervaloTiempo);
        return;
      } else {
        clearInterval(intervaloTiempo);
        mostrarModalCambioTurno(); // cambio de turno normal (no “pierde”, así que sin lose)
        const inputTodoNada = document.getElementById('inputTodoNada');
        if (inputTodoNada) inputTodoNada.value = "";
      }
    }
  });

  mostrarPregunta(preguntaActual);
  mostrarRespuesta(respuestaActual);
};

const presentarLetras = (onLetraSeleccionada) => {
   const letrasMayusculas = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
  const contenedor = document.getElementById("sectionLetrasCoop");
  contenedor.innerHTML = "";
    letrasMayusculas.forEach((letra, i) => {
    const boton = document.createElement('button');
    boton.innerHTML = letra;
    boton.setAttribute('id', `letra-${i}`);
    boton.classList.add('letra-boton'); 
    contenedor.appendChild(boton);

    boton.addEventListener('click', () => {
    boton.classList.add('letra-usada');
    onLetraSeleccionada(letra); 
      console.log("Letra seleccionada:", letra);
    });
  }); 
};

const animacionGanar = () => {
  SFX.play('win');
  const cont = document.querySelector('.sectionAhoracado');
  cont.classList.add('animate__animated', 'animate__tada');
  setTimeout(() => cont.classList.remove('animate__animated', 'animate__tada'), 1000);
};

const animacionPerder = () => {
  //SFX.play('lose');
  const cont = document.querySelector('.sectionAhoracado');
  cont.classList.add('animate__animated', 'animate__shakeX');
  setTimeout(() => cont.classList.remove('animate__animated', 'animate__shakeX'), 1000);
};



const contador = () => {
    let modal = document.getElementById("modalInicioJuegoCoop");
    let contador = document.getElementById("modalInicioJuegoCoop");
    let titulo1 = document.getElementById("tituloContadorCoop");
    for (let i = 3; i >=1; i--) {
        setTimeout(() => {
            console.log("contador: ", i);
                  SFX.play('tick');
            titulo1.innerHTML = i;
            tituloContador.classList.remove('countdown-animation');
            void tituloContador.offsetWidth; 
            tituloContador.classList.add('countdown-animation')
        }, 1000 * (3-i));
        setTimeout(() => {
            contador.style.display = "none";
              SFX.play('start');
        }, 3000);
    }
}
const generarPreguntaAleatoria = () => {
  document.getElementById('btnGenerarPreguntaCoop').addEventListener('click', () => {;
     if (!preguntasYRespuestas || preguntasYRespuestas.length === 0) {
      console.error("No hay preguntas disponibles. Asegúrate de llamar a solicitarPalabra() primero.");
      return;
    }
     const aleatorio = Math.floor(Math.random() * preguntasYRespuestas.length);
    const pregunta = preguntasYRespuestas[aleatorio].pregunta;
    const respuesta = preguntasYRespuestas[aleatorio].respuesta.toUpperCase();
    console.log("Pregunta aleatoria:", pregunta);
    console.log("Respuesta:", respuesta);
    mostrarPregunta(pregunta);
    mostrarRespuesta(respuesta);
    respuestaCorrecta = respuesta;
    reiniciarColoresLetras();
  })
};
const reiniciarColoresLetras = () => {
  const botonesLetras = document.querySelectorAll('#letras button');

  botonesLetras.forEach(boton => {
    boton.style.backgroundColor = ''; // Restaurar fondo
    boton.style.color = '';           // Restaurar color de texto
    boton.disabled = false;           // Volver a habilitar
 
    boton.classList.remove('letra-correcta', 'letra-incorrecta');
  });
};



const creacionGrupos = () => {
  let contenedor = document.getElementById("creacionGrupos"); //Sera un modal
  contenedor.style.display = "flex";
  let nombreGrupos = [];
  document.getElementById("btnCrearGrupo").addEventListener("click", () => {
    let input = document.getElementById("nombreGrupo").value;
    if (input.trim() === "") {
      alert("Por favor, ingresa un nombre para el grupo.");
      return;
    }
     let nombresGruposIngresados = input.split(",").map(n => n.trim()).filter(n => n !== "");
    nombreGrupos.push(nombresGruposIngresados);
    limpiarInputcreacionGrupos();
  

    //Seccion para añadir dinamicamente los div a los costados.
    const izquierda = document.getElementById("gruposIzquierda");
    const derecha = document.getElementById("gruposDerecha");
    const colores = ['#4cc9f0', '#00b4d8', '#3a86ff', '#8338ec', '#ff006e', '#fb5607'];
    nombresGruposIngresados.forEach((nombre) => {
      const grupoDiv = document.createElement("div");
      grupoDiv.classList.add("grupo");
      grupoDiv.textContent = nombre;
      grupos.push({nombre: nombre, puntos:0,  errores: 0});
        mostrarTurnoGrupo();
       grupoDiv.style.backgroundColor = colores[Math.floor(Math.random() * colores.length)];
     if (ladoActual === "izquierda") {
        izquierda.appendChild(grupoDiv);
        ladoActual = "derecha";
     } else {
        derecha.appendChild(grupoDiv);
        ladoActual = "izquierda";
     }
    });
   document.getElementById("gruposCreadosInfo").textContent = `Grupos actuales: ${nombreGrupos.length}`;

    if (nombreGrupos.length >= 2) {
      document.getElementById("btnComenzarJuego").classList.remove("oculto");
    }
    
  });
  document.getElementById("btnComenzarJuego").addEventListener("click", () => {
    contenedor.style.display = "none";
  });
};
const mostrarTurnoGrupo = () => {
   if (grupos.length === 0) return; 
  const grupo = grupos[ grupoActualIndex ];
const turnoDiv = document.getElementById("turnoGrupoActual");
  if (turnoDiv) {
    turnoDiv.textContent = `🎯 Turno: ${grupo.nombre}`;
  }};

const limpiarInputcreacionGrupos = () => {
  document.getElementById("nombreGrupo").value = "";
};


const mostrarGanadorFinal = () => {
  console.log("indiceActual", indiceActual);
  console.log("llamando a mostrarGanadorFinal");
  const modal = document.getElementById("modalFinalGanadorCoop");
  const mensaje = document.getElementById("mensajeFinalJuegoGanadorCoop");
  modal.style.display = "flex";
  SFX.play('win');
  let ganador = grupos.reduce((prev, curr) => (curr.puntos > prev.puntos ? curr : prev));
  let resultado = grupos.map(g => `${g.nombre}: ${g.puntos} puntos`).join('<br>');

  // ➕ Sumar victoria de ronda (persistente)
sumarRondasGanadas(ganador.nombre);

  // 🧾 Texto de histórico (solo equipos actuales)
  const historico = getRondasTexto(grupos);

  mensaje.innerHTML = `
    ¡Juego terminado!<br><br>
    ${resultado}<br><br>
    🏆 Ganador de la VUELTA: <strong>${ganador.nombre}</strong><br><br>
    <hr style="opacity:.3">
    📊 Historial de rondas ganadas (persistente):<br>
    ${historico}
  `;

  let btnEstadisticca = document.getElementById("btnEstadisticas");
  btnEstadisticca.addEventListener("click", () => {
    mostrarTablaPosiciones();
  });
};

const norm = (txt) => {
    return (txt || '')
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
};

const todooNada = ( ) => {
  console.log("indiceActual-todooNada", indiceActual);
 const btnTodoNada = document.getElementById("btnTodoNada");
  btnTodoNada.addEventListener("click", () => {
    const input = document.getElementById("inputTodoNada").value;

    if (!palabraCorrecta?.length) {
      alert("No hay una palabra activa.");
      return;
    }
    if (norm(input) === norm(palabraCorrecta)) {
      console.log("Respuesta correcta");
      const tituloRespuesta = document.getElementById("tituloRespuestaCoop");
      tituloRespuesta.innerHTML = palabraCorrecta
        .split('')
        .map(char => char === ' ' ? '&nbsp;&nbsp;' : `<span style="border-bottom: 2px solid white; padding: 0 5px;">${char}</span>`)
        .join('');
      setTimeout(() => {
        grupos[grupoActualIndex].puntos++;
        indiceActual++;
        if (indiceActual >= preguntas.length) {
          detenerTemporizador();
          console.log("Has completado todas las preguntas");
          mostrarGanadorFinal();
          return;
        } else {
          mostrarModalCambioTurno("todoNada_ok"); // motivo neutro/opcional
        }
      }, 100);
    } else {
      console.log("Todo o nada fallado");
      falloTodoNada = true;
      animacionPerder();
      mostrarModalCambioTurno("todoNada");
 
    }
    console.log("Respuesta correcta:", palabraCorrecta);
    console.log("Respuesta ingresada:", input);
  });
 


};
const mostrarModalCambioTurno = (motivo) => {
  const modal = document.getElementById('modalCambioTurno');
  const motivop = document.getElementById('textoMotivoPerdida');
  const texto = document.getElementById('textoSiguienteGrupo');
  const siguienteIndex = (grupoActualIndex + 1) % grupos.length;

  texto.innerHTML = `🎯 Turno para <strong>${grupos[siguienteIndex].nombre}</strong>`;
  let mensaje = "";
  
  if (motivo === "tiempo") {
    mensaje = "¡Se acabó el tiempo! Mejor suerte la próxima.";
    SFX.play('lose');  
  } else if (motivo === "errores") {
    mensaje = "¡Demasiados errores! El ahorcado ha perdido esta ronda.";
     SFX.play('lose'); 
  } else if (motivo === "todoNada") {
    mensaje = "¡Todo o nada fallado! El ahorcado ha perdido esta ronda.";
      SFX.play('lose'); 
  }
  else {
    mensaje = "Juego terminado.";
  }
    motivop.textContent = mensaje;
  modal.style.display = 'flex';
  reiniciarMuneco();
  let inputTodoNada = document.getElementById('inputTodoNada')
  console.log("inputTodoNada: ", inputTodoNada);
  inputTodoNada.value= "";
};

const reiniciarMuneco = () => {
      errores = 0;
      const partes = document.querySelectorAll('.parte');
      partes.forEach(part => {
        part.style.display = 'none';
      });
      
};
document.getElementById("btnSiguienteGrupo").addEventListener("click", () => {
  grupoActualIndex = (grupoActualIndex + 1) % grupos.length;
  document.getElementById("modalCambioTurno").style.display = "none";
  mostrarTurnoGrupo();
  siguientePregunta();        // Nueva palabra para el grupo
  tiempoRestante();           // Reinicia su tiempo base
});


const mostrarTablaPosiciones = () => {

  const modal = document.getElementById("modalTablaPosiciones");
  const contenedor = document.getElementById("contenidoTablaPosiciones");

  let contenido =  "<table border='1' style='width:100%; text-align:center'><tr><th>Grupo</th><th>Puntos</th><th>Errores</th></tr>";

  grupos.forEach(grupo => {
    contenido += `<tr><td>${grupo.nombre}</td><td>${grupo.puntos}</td><td>${grupo.errores}</td></tr>`;
  });

  contenido += "</table>";
  contenedor.innerHTML = contenido;
  modal.style.display = "flex";
};

const detenerTemporizador = () =>{
  clearInterval(intervaloTiempo);
  intervaloTiempo = null;
};

const reiniciarSoloJuego = () =>{
 
  errores = 0;
  indiceActual = 0;
  palabraCorrecta = "";
  palabraMostrada = [];
  palabraAdivinada = [];
  respuestaCorrecta = "";
  falloTodoNada = false;
  juegoYaIniciado= false;
  grupos.forEach(grupo => grupo.puntos = 0);
  console.log("indiceActual: ", indiceActual);
 let inputTodoNada = document.getElementById('inputTodoNada')
  console.log("inputTodoNada: ", inputTodoNada);
  let ocultarLetras = document.getElementById('sectionLetrasCoop');
  ocultarLetras.style.display = 'none';

  let ocultarTodoNada = document.getElementById('todonadaTexto');
  ocultarTodoNada.style.display = 'none';

  inputTodoNada.value= "";
  document.getElementById('cronometroJuegoCoop').style.display = 'block';
  document.getElementById('tiempoInicioJuegoCoop').style.display = 'none';
  document.getElementById('tiemporestanteCoop').textContent = "";

  document.querySelectorAll('.parte').forEach(parte => {
    parte.style.display = 'none';
  });
  document.querySelectorAll('.letra-boton').forEach(boton => {
    boton.classList.remove('letra-usada');
  });
  document.getElementById('modalFinalGanadorCoop').style.display = 'none';
  document.getElementById('contenedorReintento').style.display = 'none';

  clearInterval(intervaloTiempo);
  segundosSeleccionados = tiempoBasePorGrupo;

  let ocultarpregunta = document.getElementById('tituloCoop');
  let ocultarrespuesta = document.getElementById('tituloRespuestaCoop');
 ocultarpregunta.style.display = 'none';
 ocultarrespuesta.style.display = 'none';
};

//const rondasTotales = "coop_rondas_ganadas_V1";

const cargarRondas = () => {
  try{
    return JSON.parse(localStorage.getItem(rondasTotales)) || {};
  }catch{ return {} };
};

const guardarRondas = (rondas) => {
  localStorage.setItem(rondasTotales, JSON.stringify(rondas));
};

const sumarRondasGanadas = (nombreGrupos) => {
  const rondas = cargarRondas();
  rondas[nombreGrupos] = (rondas[nombreGrupos] || 0) + 1;
  guardarRondas(rondas);
}

const  getRondasTexto = (grupos) => {
    const r = cargarRondas();
  // Devuelve texto para mostrar en el modal, solo equipos actuales
  return grupos.map(g => `${g.nombre}: ${r[g.nombre] || 0} rondas`)
               .join('<br>');
};

const resetearHistoricoRondas = () => {
  localStorage.removeItem(rondasTotales);
};