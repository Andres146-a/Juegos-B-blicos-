

 
document.addEventListener("DOMContentLoaded", () => {
  solicitarPalabra();
  console.log("Cargado");
  iniciarJuego();
  document.getElementById('contenedorReintento').style.display = 'none';

 
  const btn = document.getElementById("btnReiniciar");
  if (btn) {
    btn.addEventListener("click", reiniciarJuego);
  }

 
  document.getElementById('btnReiniciarModal').addEventListener('click', () => {
    document.getElementById('modalFinal').style.display = 'none';
    reiniciarJuego();
  });

  document.getElementById('btnSalir').addEventListener('click', () => {
    window.location.href = "index.html";  
  });
});
let segundosSeleccionados = 0;
let intervaloTiempo = null;


const tiempoRestante = ( ) => {
 
  let contenedor = document.getElementById('tiemporestante');
  const inputSegundos = document.getElementById('segundos');

  let val = parseInt(inputSegundos.value, 10);

    if (Number.isNaN(val) || val < 1) val = 1;
  inputSegundos.value = val;

  clearInterval(intervaloTiempo);
  segundosSeleccionados = val;

  inputSegundos.addEventListener('input', () => {
    if (inputSegundos.value < 1) {
      inputSegundos.value = 1;
      alert("El tiempo mínimo es de 1 segundo.");
      console.log("Tiempo 1: ", inputSegundos.value);
      console.log("Tiempo 2: ", segundosSeleccionados);
    }
  } );

     if (segundosSeleccionados <= 5 && segundosSeleccionados > 0) {
      SFX.play('tick');
    }

  console.log("Tiempo seleccionado:", segundosSeleccionados);
  contenedor.textContent = `Tiempo restante: ${segundosSeleccionados} segundos`;
  clearInterval(intervaloTiempo);
  intervaloTiempo = setInterval(() => {
    segundosSeleccionados--;
    contenedor.textContent = `Tiempo restante: ${segundosSeleccionados} segundos`;
      if (segundosSeleccionados <= 5 && segundosSeleccionados > 0) {
      SFX.play('tick');
    }
    if (segundosSeleccionados === 0) {
          SFX.play('lose');
      clearInterval(intervaloTiempo);
      document.getElementById('modalFinal').style.display = 'flex';
    }
  }, 4000);
 
};

const iniciarJuego = () =>{
  let tiempo ;
  document.getElementById('btnIniciar').addEventListener('click', () => {
    document.getElementById('modalInicioJuego').style.display = 'flex';
    contador();
    siguientePregunta();
    generarPreguntaAleatoria();
    tiempoRestante ();
  document.getElementById('cronometroJuego').style.display = 'none';
  document.getElementById('tiempoInicioJuego').style.display = 'block';
  })
};

const generarPreguntaAleatoria = () => {
  document.getElementById('btnGenerarPregunta').addEventListener('click', () => {;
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
  })
};

const reiniciarJuego = () => {
  errores = 0;
  indiceActual = 0;
  document.getElementById('cronometroJuego').style.display = 'block';
  document.getElementById('tiempoInicioJuego').style.display = 'none';
  document.querySelectorAll('.parte').forEach(parte => {
    parte.style.display = 'none';
  });
  document.querySelectorAll('.letra-boton').forEach(boton => {
  boton.classList.remove('letra-usada');
  setTimeout(() => { location.reload();}, 100)
 clearInterval(intervaloTiempo);
document.getElementById('tiemporestante').textContent = "";

});

  const mensajeFinal = document.getElementById('mensajeFinal');
  mensajeFinal.classList.remove('animate__bounceIn');
  mensajeFinal.style.display = 'none';

  document.getElementById('contenedorReintento').style.display = 'none';

  solicitarPalabra();
};

let palabraAdiv = [];
const presentarLetras = (onLetraSeleccionada) => {
   const letrasMayusculas = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'];
  const contenedor = document.getElementById("sectionLetras");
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
 
    });
  });
     
};


let errores = 0;

let preguntasYRespuestas = []



//Funcion para solicitar la palabra a adivinar (se usa fetch)
const solicitarPalabra = async() => {
    
    try{
        const respuesta = await fetch("http://localhost:3000/api/ahorcado/ahorcado");

       

        const data = await respuesta.json();
        const idPregunta = data[0].id;
        preguntasYRespuestas = data;
        /*
         if (!data || data.length === 0) {
          console.error("No hay datos recibidos del backend");
          return;
        }
        preguntas = data.map(p => p.pregunta);
        respuestas = data.map(r => r.respuesta.toUpperCase());

        */
       for (let i = preguntasYRespuestas.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [preguntasYRespuestas[i], preguntasYRespuestas[j]] = [preguntasYRespuestas[j], preguntasYRespuestas[i]];
}
       
        indiceActual = 0;
      // siguientePregunta();
         
    }catch(error){
        console.log(error);
    }
};

let pregunta = [];

const mostrarPregunta = (pregunta) => {
  const titulo = document.getElementById("titulo");
  titulo.textContent = pregunta;
};

let palabraCorrecta = "";
let palabraMostrada = [];
const mostrarRespuesta = (respuesta) => {
  palabraCorrecta = respuesta;
 palabraMostrada = palabraCorrecta.split('').map(caracter => {
  return caracter === ' ' ? ' ' : '_';
});
  actualizarPalabraMostrada();
};

const actualizarPalabraMostrada = () => {
  const titulo = document.getElementById("tituloRespuesta");
  titulo.innerHTML = palabraMostrada.map(char => {
  return char === ' ' ? '&nbsp;&nbsp;' : `<span style="border-bottom: 2px solid white; padding: 0 5px;">${char}</span>`;
}).join('');

};

let respuesta = [];
let preguntas = [];
let preguntasAleatorias = [];
let respuestas = [];
let indiceActual = 0;



let palabraAdivinada = [];
/*
const siguientePregunta = () => {
  if (indiceActual >= preguntas.length) {
    alert("¡Has completado todas las preguntas!");
    return;
  }

  const preguntaActual = preguntas[indiceActual];
  const respuestaActual = respuestas[indiceActual];

  palabraAdivinada = [];

 presentarLetras((letra) => {
  let letraCorrecta = false;
  const partes = document.querySelectorAll('#JuegoIndividual .parte'); //sacar si no funciona el cuerpo

  const mensajeFinal = document.getElementById('mensajeFinal');
  const maxErrores = partes.length;

  for (let i = 0; i < palabraCorrecta.length; i++) {
     if (palabraCorrecta[i] === letra && palabraMostrada[i] === '_') {
      palabraMostrada[i] = letra;         
      letraCorrecta = true;
      segundosSeleccionados +=3; //incremento de tiempo para cada letra correcta
      document.getElementById('tiemporestante').textContent = `Tiempo restante: ${segundosSeleccionados} segundos`;

      break;
    }  
  }
 

  if (!letraCorrecta) {
    errores++;
        SFX.play('bad'); 
    if (errores <= maxErrores) {
      animacionPerder();
       partes[errores - 1].style.display = 'block'; 
    }

 if (errores === maxErrores) {
        SFX.play('lose');   
  animacionPerder();
  mensajeFinal.classList.add('animate__bounceIn');
  mensajeFinal.style.display = 'block';

  const modal = document.getElementById('modalFinal');
  const mensaje = document.getElementById('mensajeFinalJuego');

  modal.style.display = 'flex';
  mensaje.innerHTML = `Respondiste correctamente <strong>${indiceActual}</strong> preguntas.`;

  // No mostrar botón rosado
  document.getElementById('contenedorReintento').style.display = 'none';

  clearInterval(intervaloTiempo);
} else {
     SFX.play('ok');   
}
/*document.getElementById('btnReiniciarModal').addEventListener('click', () => {
  document.getElementById('modalFinal').style.display = 'none';
  reiniciarJuego();
});

document.getElementById('btnSalir').addEventListener('click', () => {
  window.location.href = "index.html"; // o reemplaza con la página principal
});

  }
  
  actualizarPalabraMostrada();      


// Comprobar si se ha ganado o si se completo la palabra
if (!palabraMostrada.includes("_")) {
  animacionGanar();
  indiceActual++;

  if (indiceActual >= preguntas.length) {
    const modal = document.getElementById('modalFinalGanador');
    const mensaje = document.getElementById('mensajeFinalJuegoGanador');
    modal.style.display = 'flex';
    mensaje.innerHTML = `¡Completaste todas las preguntas!<br> Total: <strong>${indiceActual}</strong>`;
    document.getElementById('contenedorReintento').style.display = 'none';
    
    clearInterval(intervaloTiempo);
  } else {
   siguientePregunta();
  }
}

});
 
  mostrarPregunta(preguntaActual);
  mostrarRespuesta(respuestaActual);
};

*/

const siguientePregunta = () => {
  if (indiceActual >= preguntasYRespuestas.length) {
    alert("¡Has completado todas las preguntas!");
    return;
  }

  const { pregunta, respuesta } = preguntasYRespuestas[indiceActual];
  mostrarPregunta(pregunta);
  mostrarRespuesta(respuesta.toUpperCase());

  indiceActual++;
};



const animacionGanar = () => {
  SFX.play('win');
    const contenedor = document.querySelector('.sectionAhoracado');
  contenedor.classList.add('animate__animated', 'animate__tada');

  setTimeout(() => {
    contenedor.classList.remove('animate__animated', 'animate__tada');
  }, 1000);
};

const animacionPerder = () => {
    const contenedor = document.querySelector('.sectionAhoracado');
  contenedor.classList.add('animate__animated', 'animate__shakeX');

  setTimeout(() => {
    contenedor.classList.remove('animate__animated', 'animate__shakeX');
  }, 1000);
};




const contador = () => {
    let modal = document.getElementById("modalInicioJuego");
    let contador = document.getElementById("modalInicioJuego");
    let titulo1 = document.getElementById("tituloContador");
    for (let i = 3; i >=1; i--) {
        setTimeout(() => {
            console.log("contador: ", i);
            titulo1.innerHTML = i;
            tituloContador.classList.remove('countdown-animation');
            void tituloContador.offsetWidth; 
            tituloContador.classList.add('countdown-animation')
        }, 1000 * (3-i));
        setTimeout(() => {
            contador.style.display = "none";
        }, 3000);
    }
}





 
 




 

 