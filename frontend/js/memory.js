// Referencias del DOM

 
const lblSegundos = document.getElementById('labelCustomSeconds');
const inpSegundos = document.getElementById('customSeconds');
const tableroEle = document.getElementById("gameBoard");  
const btnNuevaPartida = document.getElementById("btnNewGame");
const btnComoJugar = document.getElementById("btnHowTo");
const dlgTutorial = document.getElementById("modalTutorial");
const btnJugarDeNvo = document.getElementById("btnPlayAgain");
const dlgVictoria = document.getElementById('modalWin');
const dlgPerdida = document.getElementById('modalPerder');
const selDificultad = document.getElementById("selectDifficulty");
const cronometroEl = document.getElementById("timer");

const puntajeEl = document.getElementById("score");

const selModo = document.getElementById("timerMode"); 
const inpSeg = document.getElementById("customSeconds");    



const iconosBiblia = ['🌈','🕊️','🐳','🐟','🧺','🐑','🦁','🏺','🗝️','🌟','📜','🎺','🪨','⛪','✝️','🍞','🍷','🕯️','🚢','🌿','🐫','🪓','🧭','👑','🪄','🕎','🪬','🪙','🪔','🌊','🐍','🧱'];

//variables globales
const estado = {
    tamano: 6,
    paresTotales : 0,
    paresAcertados : 0,
    primera: null,
    segunda: null,
    bloqueado: false,
    movimientos: 0,
    puntaje: 0,
    idIntervalo: null,
    iniciado: null,
    modo: 'stopwatch',
    restante: 0,
}
estado.modo = selModo?.value || 'stopwatch';
const syncModoSegundosUI = ()=>{
     const esCuentaRegresiva = (estado.modo === 'countdown');
  // mostrar/ocultar
  lblSegundos.hidden = !esCuentaRegresiva;
  inpSegundos.hidden = !esCuentaRegresiva;
  // habilitar/deshabilitar
  inpSegundos.disabled = !esCuentaRegresiva;
}
const mezclarCartas = (array) => {
    for (let i= array.length - 1; i>0; i--){
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    };
    return array;
};


//Genera N cantidad de simbolos (suficientes para 32 cartas)

/*const generarSimbolos = (cantidad) => {
    const base = [];

    //de momento se utilziara emojis
    let codigo = 0x1F300;
    while (base.length < cantidad && codigo < 0x1F64F){
        base.push(String.fromCodePoint(codigo));
        codigo++;
    };

const letras = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numeros = '0123456789';
  for (const ch of (letras + numeros)) {
    if (base.length >= cantidad) break;
    base.push(ch);
  }
  return base.slice(0, cantidad);
};
*/
const generarSimbolos= (n) => {
    return iconosBiblia.slice(0, n);
}

const generarCartas = (simbolo) => {
    const carta = document.createElement("div");
    carta.classList.add("card");
    carta.dataset.symbol = simbolo;
    carta.setAttribute('role', 'button');
    carta.setAttribute('tabindex', '0');
    carta.setAttribute('aria-pressed', 'false');

    const interior = document.createElement("div");
    interior.classList.add("card-inner");
    
    const reverso = document.createElement("div");
   reverso.className = 'card-face card-back';
    reverso.textContent = '';

    const frente = document.createElement('div');
    frente.className = 'card-face card-front';
    frente.textContent = simbolo;
    interior.append(reverso, frente);
    carta.append(interior);
 
    carta.addEventListener('click', alClicCarta);
    carta.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
      carta.click();
      }
 
    });
    return carta;

};

const crearTablero = (tamano) => {
    estado.tamano = tamano;
    tableroEle.innerHTML = '';
tableroEle.style.gridTemplateColumns = `repeat(${tamano}, minmax(0, 1fr))`;


    estado.paresTotales = (tamano * tamano) / 2 ;
    const simbolos = generarSimbolos(estado.paresTotales);
    const mazo = mezclarCartas([...simbolos, ...simbolos]);
    mazo.forEach((sim) => tableroEle.appendChild(generarCartas(sim)));
    
}

const alClicCarta = (e) =>{ 
    const carta = e.currentTarget;
    if (!estado.iniciado   || estado.bloqueado) return;
    if (carta.classList.contains('matched') || carta === estado.primera) return;

    carta.classList.add('is-flipped');
    carta.setAttribute('aria-pressed', 'true');
 
    if (!estado.primera){
        estado.primera = carta;
        return;
    }

    estado.segunda = carta;
    estado.movimientos++;
const coincide = estado.primera.dataset.symbol === estado.segunda.dataset.symbol;
  if (coincide) {
    // Coincidencia
    [estado.primera, estado.segunda].forEach((c) => {
      c.classList.add('matched');
      c.style.pointerEvents = 'none';
      c.removeEventListener('click', alClicCarta);
    });
    estado.paresAcertados++;
    actualizarPuntajePorAcierto();
    limpiarSeleccion();

    if (estado.paresAcertados === estado.paresTotales) {
      finalizarJuego();
    }
  } else {
    // No coincide
    estado.bloqueado = true;
    setTimeout(() => {
      estado.primera.classList.remove('is-flipped');
      estado.primera.setAttribute('aria-pressed', 'false');
      estado.segunda.classList.remove('is-flipped');
      estado.segunda.setAttribute('aria-pressed', 'false');
      limpiarSeleccion();
      estado.bloqueado = false;
    }, 650);
  }
}

function limpiarSeleccion() {
  estado.primera = null;
  estado.segunda = null;
}

// ========= Puntaje & Tiempo =========
const actualizarPuntajePorAcierto= () => {
  /*
  const penalTiempo = Math.floor(estado.tiempo / 5);
  const penalMovs = Math.max(0, estado.movimientos - 2);
  const base = 1;

  estado.puntaje = Math.max(1, base - penalTiempo - penalMovs);
  puntajeEl.textContent = estado.puntaje;
  */
  estado.puntaje += 1;
  puntajeEl.textContent = estado.puntaje;
}

const  iniciarCronometro = () => {

  detenerCronometro();
  estado.tiempo = 0;

  if (estado.modo === 'countdown') {
    estado.restante = Math.max(10, parseInt(inpSeg.value || '120', 10));
    renderTiempo(estado.restante);
    estado.idIntervalo = setInterval(() => {
      estado.restante--;
      renderTiempo(estado.restante);
      if (estado.restante <= 0) {
        clearInterval(estado.idIntervalo);
        estado.idIntervalo = null;
        // tiempo agotado: fin forzado
        finalizarJuego(true); // true = por tiempo
      }
    }, 1000);
  } else {
    // modo relax


    renderTiempo(0);
    estado.idIntervalo = setInterval(() => {
      estado.tiempo++;
      renderTiempo(estado.tiempo);
    }, 1000);
  }
}
const renderTiempo = (valor) => {
     if (estado.modo === 'countdown') {
    const m = Math.floor(valor / 60), s = valor % 60;
    cronometroEl.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  } else {
    const m = Math.floor(estado.tiempo / 60), s = estado.tiempo % 60;
    cronometroEl.textContent = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  }
}
const detenerCronometro = () => {
  if (estado.idIntervalo) clearInterval(estado.idIntervalo);
  estado.idIntervalo = null;
}

// ========= Ciclo de juego =========
const iniciarJuego = () => {
  reiniciarJuego(); // limpia marcador/estado/tablero
  const tam = parseInt(selDificultad.value, 10) || 6;
  crearTablero(tam);
  iniciarCronometro(); // Por defecto sera el timer relax (incremento)
  estado.iniciado = true;
}

const finalizarJuego = (porTiempo = false ) => {
 detenerCronometro();
  estado.iniciado = false;

  // si acabó por tiempo y no completó, muestra mensaje y no sumes bonus
  /*if (porTiempo && estado.paresAcertados !== estado.paresTotales) {
    dlgPerdida?.showModal?.();
  }
*/
const gano = estado.paresAcertados === estado.paresTotales && !porTiempo;
const base = estado.puntaje;
  // bonus contrarreloj si ganó antes de cero
 const bonus = (gano && estado.modo === 'countdown')
    ? Math.max(0, estado.restante) * 2   // ajusta la fórmula si quieres
    : 0;
  const total = base + bonus;
 const modal = gano ? dlgVictoria : dlgPerdida;

const timeElement = modal?.querySelector('[data-final="time"]');
if (timeElement) {
  timeElement.textContent = cronometroEl.textContent;
}
  renderDetallePuntos(modal, base, bonus, total);
  modal?.showModal?.();
}

const reiniciarJuego = () => {
  detenerCronometro();
  estado.paresAcertados = 0;
  estado.movimientos = 0;
  estado.puntaje = 0;
  estado.bloqueado = false;
  estado.iniciado = false;
  limpiarSeleccion();

  tableroEle.innerHTML = '';
  cronometroEl.textContent = '00:00';
  puntajeEl.textContent = '0';
}

// ========= Eventos de UI =========
btnNuevaPartida  && btnNuevaPartida.addEventListener('click', iniciarJuego);
btnJugarDeNvo && btnJugarDeNvo.addEventListener('click', () => {
  dlgVictoria?.open && dlgVictoria.close();
  dlgPerdida?.open && dlgPerdida.close();
  iniciarJuego();
});
document.getElementById('btnPlayAgainLose')?.addEventListener('click', () => {
  dlgPerdida?.close();
  iniciarJuego();
});
btnComoJugar  && btnComoJugar.addEventListener('click', () => dlgTutorial?.showModal());
document.querySelectorAll('[data-close="modalTutorial"]').forEach((b) =>
  b.addEventListener('click', () => dlgTutorial?.close())
);
document.querySelectorAll('[data-close="modalWin"]').forEach((b) =>
  b.addEventListener('click', () => dlgVictoria?.close())
);
document.querySelectorAll('[data-close="modalPerder"]').forEach((b) =>
 b.addEventListener('click', () => dlgPerdida?.close())
);
reiniciarJuego();


 selDificultad?.addEventListener('change', () => {
  const s = parseInt(selDificultad.value,10);
  inpSeg.value = s === 4 ? 10 : s === 6 ? 150 : 300;
});

selModo?.addEventListener('change', () => {
  estado.modo = selModo.value;      // 'stopwatch' | 'countdown'
  syncModoSegundosUI();
  reiniciarJuego();
});
syncModoSegundosUI();

const renderDetallePuntos = (modal, base, bonus, total) => {
  const scoreSpan = modal?.querySelector('[data-final="score"]');
  const scoreP    = scoreSpan?.closest('p');

  modal?.querySelectorAll('[data-dyn="detalle-score"]').forEach(n => n.remove());


 const pBase = document.createElement('p');
  pBase.className = 'modal__stat';
  pBase.setAttribute('data-dyn', 'detalle-score');
  pBase.innerHTML = `<strong>Puntos (sin bonus):</strong> <span>${base}</span>`;


    const pBonus = document.createElement('p');
  pBonus.className = 'modal__stat';
  pBonus.setAttribute('data-dyn', 'detalle-score');
  pBonus.innerHTML = `<strong>Bonus:</strong> <span>${bonus}</span>`;

   if (scoreP && scoreP.parentNode) {
    scoreP.parentNode.insertBefore(pBase, scoreP);
    scoreP.parentNode.insertBefore(pBonus, scoreP);
  }
    if (scoreSpan) scoreSpan.textContent = String(total);
};