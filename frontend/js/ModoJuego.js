//Selecionador  de id del archivo ahoracado.html
const menuAhorcado = document.getElementById('menu-ahorcado'); //<- Div de menu ahoracado
const ahorcadoJuego = document.getElementById('ahorcado-Juego'); // <- Div para mostrar el Juego
const btnJugarIndividual = document.getElementById('btn-individualmente');
const btnJugarCooperativo = document.getElementById('btn-cooperativo');
const saludo = document.getElementById('subtitulo');
const juegosConfig = {
  "Ahorcado Bíblico": {
    individual: {
      desc: "Pon a prueba tu memoria bíblica resolviendo palabras ocultas tú solo.",
      img: "../img/Ahorcad.png"
    },
    cooperativo: {
      desc: "Forma equipo y descubran juntos las palabras ocultas de la Biblia.",
      img: "../img/AhorcadoCoope.png"
    }
  },
  "Batalla Bíblica": {
    individual: {
      desc: "Lucha solo contra desafiantes preguntas bíblicas y demuestra tu conocimiento.",
      img: "../img/BatallaIndividual.png"
    },
    cooperativo: {
      desc: "Enfréntense en equipos para responder preguntas y ganar la batalla bíblica.",
      img: "../img/BatallaCoopera.png"
    }
  },
  "Memoria Bíblica": {
    individual: {
      desc: "Encuentra los pares de versículos y símbolos tú solo.",
      img: "../img/MemoriaIndividual.png"
    
    },
    //Cooperativo no existe, pero no voy a diseñar una condicional para este caso, solo lo oculto en el HTML xd
    cooperativo: {
      desc: "Trabajen juntos para encontrar los pares de versículos y símbolos.",
      img: "../img/BatallaCoopera.png"
    }
  },
  "Ajustes": {
    individual: {
      desc: "Configura tu experiencia de juego personalizada.",
      img: "../img/settings.jpg"
    },
    cooperativo: {
      desc: "Ajusta opciones generales para todos los jugadores.",
      img: "../img/settings.jpg"
    }
  }
};

const cambiarAModoJuego = (titulo, pagina) => {
    localStorage.setItem("title", titulo); //Almacenamos el valor "titulo" en la variable "title" que esta dentro del navegador
    localStorage.setItem("pag", pagina);
    console.log("Cambiar a ModoJuego llamado");
    
    setTimeout(() => {
        window.location.href = "../paginas/ModoJuego.html";
    }, 100);
};
window.onload = () => {



    console.log("Página cargada");

    // Recuperar valores de localStorage
    let title = localStorage.getItem("title");
    let pag = localStorage.getItem("pag");

    console.log("Título recuperado:", title);
    console.log("Página recuperada:", pag);

    //Mensaje de saludo 
    if (saludo) {
        saludo.textContent = `${saludo.textContent} Estas en ${title}`;
    } else {
        console.log("Error: No se encontró el elemento saludo.");
    }  
    
    if (!title || !pag) {
        console.log("Error: No se recuperaron correctamente title y pag desde localStorage.");
        return; // Evitar errores si los valores son null
    }

    //Eventos de click 

    if (btnJugarIndividual && btnJugarCooperativo) {
        btnJugarIndividual.addEventListener('click', () => seleccionarJuegoI(title, pag));
        btnJugarCooperativo.addEventListener('click', () => seleccionarJuegoC(title, pag));
    } else {
        console.log("Error: No se encontraron los botones.");
    }

    if (pag === "../paginas/memory.html" ) {
    btnJugarCooperativo.style.display = 'none';
    const modoCooperativo = document.getElementById('img-cooperativo').style.display = 'none';
    }

        // Seleccionar elementos de tarjetas
const imgIndividual = document.getElementById("img-individual");
const imgCooperativo = document.getElementById("img-cooperativo");
const descIndividual = document.getElementById("desc-individual");
const descCooperativo = document.getElementById("desc-cooperativo");

// Cambiar según el juego
if (juegosConfig[title]) {
  descIndividual.textContent = juegosConfig[title].individual.desc;
  descCooperativo.textContent = juegosConfig[title].cooperativo.desc;

  imgIndividual.style.backgroundImage = `url('${juegosConfig[title].individual.img}')`;
  imgCooperativo.style.backgroundImage = `url('${juegosConfig[title].cooperativo.img}')`;
} else {
  console.log("Error: No se encontró configuración para el juego", title);
}
};
//Hacer 2 funciones dependiendo del tipo de juego  || cooperativo o individual
//funciones para devolver el tipo de juego || individual o cooperativo

document.addEventListener('DOMContentLoaded', () => {
    const mostrarIndividual = localStorage.getItem('mostrarI');
    const optionIndividual = document.querySelector('.JuegoIndividual');
    const optionCooperativo = document.querySelector('.JuegoCooperativo');

    if (mostrarIndividual === 'true') {
        optionIndividual.style.display = 'block';
        optionCooperativo.style.display = 'none';
    } else {
        optionIndividual.style.display = 'none';
        optionCooperativo.style.display = 'block';
    }
});

const seleccionarJuegoI = (titulo, pagina) => {
    console.log("SeleccionarJuego ejecutado con:", titulo, "|| ||", pagina);
    if (pagina === "../paginas/ahorcado.html" || pagina === "../paginas/batalla.html" || pagina === "../paginas/memory.html" || pagina === "ajuste.html") {
        localStorage.setItem("mostrarI", 'true'); 
        window.location.href = `../paginas/${pagina}`;
  } else {
      console.log("Error: Página no reconocida.");
  }
};

const seleccionarJuegoC = (titulo, pagina) => {
    console.log("SeleccionarJuego ejecutado con:", titulo, "----", pagina);

    if (pagina === "../paginas/ahorcado.html" || pagina === "../paginas/batalla.html" || pagina === "ajuste.html") {
        localStorage.setItem('mostrarI', 'false');
        setTimeout( () => window.location.href = `../paginas/${pagina}`, 200 );
    } else {
        console.log("Error: Página no reconocida.");
    }
    
  };

 