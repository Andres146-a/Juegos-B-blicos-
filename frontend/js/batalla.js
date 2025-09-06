
(function () {
  const API_BASE = 'http://localhost:3000/api/batalla/batalla'; // <-- ajusta si es distinto

  // ---------- Fetch helpers ----------
  async function fetchJSON(url, options = {}) {
    const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try { const err = await res.json(); if (err?.error) msg = err.error; } catch {}
      throw new Error(msg);
    }
    return res.json();
  }
 const D_KEYS = ['FACIL','MEDIA','DIFICIL'];
 const BatallaAPI = {
    async obtenerAleatoria({ dificultad, categoria, usedIds = [] }) {
      const q = new URLSearchParams({
        ...(dificultad ? { dificultad } : {}),   // evita enviar "dificultad=undefined"
        ...(categoria ? { categoria } : {}),
        ...(usedIds.length ? { usedIds: usedIds.join(',') } : {}),
      });
      return fetchJSON(`${API_BASE}/aleatoria?${q.toString()}`);
    },

    async validarRespuesta(opcionId) {
      return fetchJSON(`${API_BASE}/validar`, {
        method: 'POST',
        body: JSON.stringify({ opcionId }),
      });
    },

    async contar({ dificultad, categoria } = {}) {
      const q = new URLSearchParams({
        ...(dificultad ? { dificultad } : {}),
        ...(categoria ? { categoria } : {}),
      });
      const url = `${API_BASE}/contar?${q.toString()}`;
      console.log('[CONTAR][REQ]', url);

      const data = await fetchJSON(url);
      console.log('[CONTAR][RES RAW]', data);

      let total = 0;
      if (typeof data === 'number') {
        total = data;
      } else if (data && typeof data === 'object') {
        if (data.total != null) {
          total = Number(data.total) || 0;
        } else if (dificultad && (data[dificultad] != null || data[dificultad?.toUpperCase()] != null)) {
          total = Number(data[dificultad] ?? data[dificultad.toUpperCase()]) || 0;
        } else {
          total = Object.values(data).map(v => Number(v) || 0).reduce((a,b)=>a+b,0);
        }
      }
      console.log('[CONTAR][PARSED]', total);
      return total;
    },

    async listar({ dificultad, categoria } = {}) {
      const q = new URLSearchParams({
        ...(dificultad ? { dificultad } : {}),
        ...(categoria ? { categoria } : {}),
      });
      return fetchJSON(`${API_BASE}?${q.toString()}`); // array de preguntas
    }
  };
  // ---------- Estado ----------
  const estado = {
    scores: [], // puntajes de cada equipo
    tiempoPorNivel: { FACIL: 30, MEDIA: 25, DIFICIL: 20 },
    dificultadActual: 'FACIL', // FACIL -> MEDIA -> DIFICIL
    usedIds: [],
    rondaActual: 1,
    rondasTotales: 20, // Ajustable para partidas más cortas/largas
    grupoActualIndex: 0,
    equipos: [], // se irán sumando desde la creación
    selectedOpcionId: null,
    preguntaActual: null, // DTO de /batalla/aleatoria
    timerId: null,
    tiempoRestante: 30,
    comodinesEquipos: [], 
    planDificultad: [], 
    planIndex: 0,  
    puntosManualesActivos: true,
  modoDesempate: false,
  rondaDesempate: 0,
  maxRondasDesempate: 2,  
  equiposDesempate: []
  };
estado.comodines = {
  cincuenta: true,   // 50/50
  publico:  true,    // Público
  bible:    true,    // Referencia
  profeta:  true     // Profeta (Pista)
};
estado.correctIndexCache = null;
  // ---------- Utils / DOM ----------
  const $ = (id) => document.getElementById(id);
  const els = {
      btnTogglePuntos: $('btnTogglePuntos'),
    btnStart: $('btnStart'),
    btnMute: $('btnMute'),
    btnInicio: $('btnInicio'),
    //Header
    siteHeader: $('site-header'),
    // Main
    siteMain: $('site-main'),
    // HUD
    roundValue: $('roundValue'),
    comodin: $('lifelinesPanel'),
    hudTimerBox: $('hud__itemhud__timer'),
    hudLabel: $('hud__label'),
    hudValue: $('hud__value'),
    totalScore: $('totalScore'),
    progreso: $('progreso'),
    barraProgreso: $('barraprogreso'),

    // Panel equipos
    teamsWrap: $('teams'),
    turnChip: $('turnChip'),

    interrogante: $('interrogante'),

    // Pregunta
    panelquestion: $('questionpanel'),
    qNumber: $('qNumber'),
    qText: $('qText'),
    options: $('options'),
    btnPass: $('btnPass'),
    btnReveal: $('btnReveal'),
    btnConfirm: $('btnConfirm'),
    refBiblica: $('refBiblica'),

    // Modales
    tiempoInicial: $('tiempoInicial'),
    tiempoInicialValor: $('tiempoInicialValor'),

    // Modal siguiente grupo
    modalSiguiente: $('siguienteGrupo'),
    razon: $('razon'),
    siguienteGrupoNombre: $('siguienteGrupoNombre'),
    btnSiguienteGrupo: $('btnSiguienteGrupo'),

    // Creación grupos
    contCreacionGrupos: $('contenedor_CreacionGrupos'),
    inputNombreGrupo: $('nombreGrupo'),
    btnCrearGrupo: $('btn_crear_grupo'),
    btnAceptarCreacion: $('btnAceptarCreacion'),
    container: $('container'), // tablero principal
    team: $('team'), // primer team DIV
  };

const modalEl = document.getElementById('lifelineModal');
const modalTitleEl = document.getElementById('modalTitle');
const modalContentEl = document.getElementById('modalContent');
modalEl?.querySelector('.close-modal')?.addEventListener('click', () => {
  modalEl.style.display = 'none';
});
function abrirModalComodin(titulo, html) {
  if (!modalEl) return;
  modalTitleEl.textContent = titulo;
  modalContentEl.innerHTML = html;
  modalEl.style.display = 'block';
}
const lifelineDefaults = () => { // { cincuenta: true, publico: true, bible: true, profeta: true } = {
   return { cincuenta: true, publico: true, bible: true, profeta: true };
}
// Desactivar botón visualmente
function desactivarLifeline(key) {
  estado.comodines[key] = false;
  const btn = document.querySelector(`.lifeline[data-life="${key}"]`);
  if (btn) {
    btn.setAttribute('aria-pressed', 'true');
    btn.disabled = true;
  }
}

// Devuelve NodeList de botones de opciones activos (A..D)
function getOptionButtons() {
  return [...els.options.querySelectorAll('.option.neon-option')].filter(b => b.style.display !== 'none');
}

// Devuelve índice visual (0..N-1) del botón dentro de getOptionButtons()
function indexDeBoton(btn) {
  return getOptionButtons().indexOf(btn);
}
function getScoreEl(index) {
  // 1) intenta por ID clásico: score1, score2, ...
  let el = document.getElementById(`score${index + 1}`);
  if (el) return el;

  // 2) fallback por data-team en la card
  el = document.querySelector(`.team[data-team="${index + 1}"] .team__score`);
  return el || null;
}


function pintarScore(index) {
  const el = getScoreEl(index);
  if (el) el.textContent = String(estado.scores[index] ?? 0);
}
const firstScoreEl =
  document.getElementById('score1') ||
  document.querySelector('.team .team__score');

if (firstScoreEl && !firstScoreEl.id) {
  firstScoreEl.id = 'score1';
}
function pintarTodosScores() {
  estado.scores.forEach((_, i) => pintarScore(i));
}

function setTotalScore() {
  const total = estado.scores.reduce((a, b) => a + (Number(b) || 0), 0);
  els.totalScore.textContent = String(total);
}

// Suma/resta puntos al equipo i, nunca < 0
function iniciarDesempate() {
  estado.dificultadActual = 'DIFICIL';
  estado.modoDesempate = true;
  console.log('¡Iniciando desempate!');
  
  // Continuar con la siguiente pregunta normal
  siguientePregunta();
}

// Modifica la función de actualizar puntaje para desempate:
function actualizarPuntajeEquipo(idx, delta) {
  if (idx < 0 || idx >= estado.equipos.length) return;
  
  // Durante desempate, los puntos valen doble
  const multiplicador = estado.modoDesempate ? 2 : 1;
  const puntajeReal = delta * multiplicador;
  
  const prev = Number(estado.scores[idx] || 0);
  const next = Math.max(0, prev + puntajeReal);
  estado.scores[idx] = next;

  const el = getScoreEl(idx);
  if (el) el.textContent = String(next);

  setTotalScore();
}

// Descubre y cachea el índice correcto en la pregunta actual.
// Llama a /validar de forma mínima hasta encontrarla.
async function obtenerIndiceCorrecto() {
  if (estado.correctIndexCache !== null) return estado.correctIndexCache;

  const btns = getOptionButtons();
  for (let i = 0; i < btns.length; i++) {
    const opcionId = btns[i].dataset.opcionId;
    if (!opcionId) continue;
    try {
      const { correcta } = await BatallaAPI.validarRespuesta(opcionId);
      if (correcta) {
        estado.correctIndexCache = i;
        return i;
      }
    } catch (e) {
      console.error('validarRespuesta en 50/50:', e);
    }
  }
  return null;
}

 function setRoundHUD() {
  const rondasTotales = estado.rondasTotales || 20; 
 console.log('[HUD] rondaActual=', estado.rondaActual,
              'rondasTotales=', rondasTotales,
              'dificultadActual=', estado.dificultadActual,
              'grupoActualIndex=', estado.grupoActualIndex);
  els.roundValue.textContent = `${estado.rondaActual} / ${rondasTotales}`;
}

async function usar5050() {
  if (!estado.comodines.cincuenta) return;
  const btns = getOptionButtons();
  if (btns.length < 3) { desactivarLifeline('cincuenta'); return; }

  const correctIdx = await obtenerIndiceCorrecto();
  if (correctIdx == null) { abrirModalComodin('50/50', '<p>No disponible para esta pregunta.</p>'); return; }

  // Eliminar (deshabilitar) dos incorrectas al azar
  const indices = btns.map((_, i) => i).filter(i => i !== correctIdx);
  // shuffle
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random()*(i+1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const aEliminar = indices.slice(0, 2);

  aEliminar.forEach(i => {
    const b = btns[i];
    b.classList.add('is-disabled');
    b.style.pointerEvents = 'none';
    b.style.opacity = '0.45';
  });

  desactivarLifeline('cincuenta');
}
function generarEncuesta(total, correctIdx) {
  const pCorrecta = Math.floor(45 + Math.random()*25); // 45–70
  let restante = 100 - pCorrecta;
  const vals = Array.from({length: total}, () => 0);
  vals[correctIdx] = pCorrecta;

  const otros = Array.from({length: total}, (_,i)=>i).filter(i=>i!==correctIdx);
  for (let k=0; k<otros.length; k++) {
    const slot = (k === otros.length-1) ? restante : Math.floor(Math.random()*(restante+1));
    vals[otros[k]] = slot;
    restante -= slot;
  }
  return vals;
}
//Desempate:
function verificarYRealizarDesempate() {
  // Solo verificar empate si el juego regular ha terminado
  if (estado.rondaActual <= estado.rondasTotales) {
    return false;
  }
  
  const scores = estado.scores;
  const maxScore = Math.max(...scores);
  
  // Contar cuántos equipos tienen el puntaje máximo
  const equiposEmpatados = scores.filter(score => score === maxScore).length;
  
  if (equiposEmpatados > 1 && maxScore > 0) {
    // ¡Hay empate!
    estado.modoDesempate = true;
    estado.rondaDesempate = 0;
    estado.equiposDesempate = scores.map((score, index) => 
      score === maxScore ? index : -1
    ).filter(i => i !== -1);
    
    abrirModalDesempate(maxScore);
    return true;
  }
  return false;
}
async function preguntaDesempate() {
  try {
    const p = await BatallaAPI.obtenerAleatoria({
      dificultad: 'DIFICIL',
      usedIds: estado.usedIds,
    });
    
    if (p && p.id) {
      estado.usedIds.push(p.id);
      renderPregunta(p);
      iniciarTimer();
      return true;
    }
    return false;
  } catch (e) {
    console.error('Error en desempate:', e);
    return false;
  }
}

function abrirModalDesempate(puntuacion) {
  const modal = document.getElementById('modalDesempate');
  const textoEmpate = document.getElementById('textoEmpate');
  
  textoEmpate.textContent = `Tenemos un empate con ${puntuacion} puntos.`;
  modal.style.display = 'block';
  
  // Configurar el botón de comenzar desempate
  document.getElementById('btnComenzarDesempate').onclick = () => {
    modal.style.display = 'none';
    iniciarDesempate();
  };
}
function iniciarDesempate() {
  estado.dificultadActual = 'DIFICIL';
  estado.modoDesempate = true;
  console.log('¡Iniciando desempate!');
  
  // Continuar con la siguiente pregunta normal
  siguientePregunta();
}

function siguientePreguntaDesempate() {
  if (estado.rondasDesempate >= estado.maxRondasDesempate) {
    // Fin del desempate
    mostrarResultadosFinales();
    return;
  }
  
  preguntaDesempate().then(success => {
    if (!success) {
      // Si no hay preguntas difíciles, usar cualquier dificultad
      estado.dificultadActual = null;
      siguientePregunta();
    }
  });
}




// Comodines

async function usarPublico() {
  if (!estado.comodines.publico) return;
  const btns = getOptionButtons();
  const correctIdx = await obtenerIndiceCorrecto();
  if (correctIdx == null) { abrirModalComodin('Público', '<p>No disponible para esta pregunta.</p>'); return; }

  const porcentajes = generarEncuesta(btns.length, correctIdx);
  const letras = ['A','B','C','D','E','F'];
  const filas = porcentajes.map((p, i) => `
    <div class="poll-row" style="display:flex;align-items:center;gap:10px;margin:10px 0;">
      <div class="poll-label" style="width:26px;text-align:right;font-weight:700;">${letras[i]}</div>
      <div class="poll-bar-wrap" style="flex:1;background:rgba(255,255,255,.08);border-radius:999px;overflow:hidden;height:14px;">
        <div class="poll-bar" style="height:100%;width:${p}%"></div>
      </div>
      <div class="poll-val" style="width:48px;text-align:right;">${p}%</div>
    </div>`).join('');

  abrirModalComodin('Ayuda del público', filas);
  desactivarLifeline('publico');
}
function usarReferencia() {
  if (!estado.comodines.bible) return;
  const p = estado.preguntaActual || {};
  const partes = [];
  if (p.libro) partes.push(p.libro);
  if (p.capitulo) partes.push(String(p.capitulo));
  const versos = (p.versoInicio ? `${p.versoInicio}` : '') + (p.versoFin ? `-${p.versoFin}` : '');
  const ref = partes.length ? `${partes.join(' ')}${versos ? `:${versos}` : ''}` : '(sin referencia)';

  const html = `
    <p style="margin:0 0 6px"><strong>${ref}</strong></p>
    ${p.textoVersiculo ? `<blockquote style="opacity:.9; line-height:1.5">${p.textoVersiculo}</blockquote>` : '<p class="muted">Usa esta referencia para orientar la respuesta.</p>'}
  `;
  abrirModalComodin('Referencia bíblica', html);
  desactivarLifeline('bible');
}
async function usarProfeta() {
  if (!estado.comodines.profeta) return;

  const p = estado.preguntaActual || {};
  let pista = (p.pista || '').trim();

  if (!pista) {
    const btns = getOptionButtons();
    const correctIdx = await obtenerIndiceCorrecto();
    if (correctIdx != null) {
      const txt = btns[correctIdx].querySelector('.option__text')?.textContent?.trim() || '';
      if (txt) pista = `Pista: empieza con “${txt[0]}”.`;
    }
  }
  if (!pista) pista = 'No hay pista disponible para esta pregunta.';

  abrirModalComodin('Mensaje del Profeta', `<p style="line-height:1.6">${pista}</p>`);
  desactivarLifeline('profeta');
}
function actualizarTurnoTexto() {
  const turnoEl = document.getElementById("turntext");
  if (turnoEl && estado.equipos.length > 0) {
    const equipoActual = estado.equipos[estado.grupoActualIndex];
    turnoEl.innerHTML = `Turno de: <span style="font-weight: 700;">${equipoActual}</span>`;
  }
}
function setTurnChip() {
  const nombre = estado.equipos[estado.grupoActualIndex] || 'Equipo';
  const chip = els.turnChip;
  const nameSpan = chip?.querySelector('.team-turn-name');
  if (nameSpan) nameSpan.textContent = nombre;
  chip?.classList.add('animate__pulse');
  setTimeout(() => chip?.classList.remove('animate__pulse'), 600);
  
  // Actualizar el texto del turno - asegúrate de que esta parte esté
  const turnoEl = document.getElementById("turntext");
  if (turnoEl) {
    turnoEl.innerHTML = `Turno de: <span style="font-weight: 700;">${nombre}</span>`;
  }
  
  renderLifelineButtons();
}

  function setTimerLabel() {
    els.hudLabel.textContent = 'Tiempo Restante';
  }

 function setRefBiblica(p) {
  const parts = [];
  if (p?.libro) parts.push(p.libro);
  if (parts.length) {
    els.refBiblica.textContent = `Ref: ${parts.join(' ')}`;
  }
 
}

/*
function setRefBiblica(p) {
  const parts = [];
  if (p?.libro) parts.push(p.libro);
  return; // Esto detiene la ejecución de la función
  if (p?.capitulo) parts.push(String(p.capitulo));
  const versos = (p?.versoInicio ? `${p.versoInicio}` : '') + (p?.versoFin ? `-${p.versoFin}` : '');
  els.refBiblica.textContent = parts.length ? `Ref: ${parts.join(' ')}`;
}

*/
  function limpiarSeleccionOpciones() {
    [...els.options.querySelectorAll('.option')].forEach(btn => {
      btn.setAttribute('aria-checked', 'false');
      btn.classList.remove('selected', 'ok', 'bad');
      btn.querySelector('.option-feedback')?.classList.remove('ok', 'bad');
      btn.classList.remove('is-disabled');
       btn.style.pointerEvents = '';
       btn.style.opacity = '';
    });
    estado.selectedOpcionId = null;
    els.btnConfirm.disabled = true;
  }

  function renderPregunta(p) {
    estado.correctIndexCache = null;
    estado.preguntaActual = p;
    els.qText.textContent = p.enunciado;
    els.qNumber.textContent = `Pregunta ${estado.rondaActual}`;
    setRefBiblica(p);

    // Mapear opciones A..D existentes en el DOM
    const optionButtons = [...els.options.querySelectorAll('.option.neon-option')];
    limpiarSeleccionOpciones();
    optionButtons.forEach((btn, i) => {
      const op = p.opciones[i]; // asumimos 4 opciones mínimo
      if (!op) return;
      btn.dataset.opcionId = op.id;
      const textSpan = btn.querySelector('.option__text');
      if (textSpan) textSpan.textContent = op.texto;
      btn.style.display = ''; // por si se ocultaron
    });

    // Si hay menos de 4 opciones, oculta las restantes
    for (let i = p.opciones.length; i < 4; i++) {
      const btn = optionButtons[i];
      if (btn) btn.style.display = 'none';
    }
  }

  function seleccionarOpcion(btn) {
    limpiarSeleccionOpciones();
    btn.setAttribute('aria-checked', 'true');
    btn.classList.add('selected');
    estado.selectedOpcionId = btn.dataset.opcionId || null;
    els.btnConfirm.disabled = !estado.selectedOpcionId;
  }

  function iniciarTimer() {
    clearInterval(estado.timerId);
    estado.tiempoRestante = estado.tiempoPorNivel[estado.dificultadActual] || 30;
    setTimerLabel();
    els.hudValue.textContent = estado.tiempoRestante;

    estado.timerId = setInterval(() => {
      estado.tiempoRestante -= 1;
      els.hudValue.textContent = estado.tiempoRestante;
      if (estado.tiempoRestante <= 0) {
        clearInterval(estado.timerId);
        // tiempo agotado: mostrar modal de siguiente grupo
        abrirModalSiguiente('Se acabó el tiempo');
        actualizarPuntajeEquipo(estado.grupoActualIndex, -1);
      }
    }, 1000);
  }

  function cerrarModalCreacion() {
    els.siteMain.style.display = 'block';
    els.contCreacionGrupos.style.display = 'none';

  }

function mostrarGruposConPuntos() {
  console.log('mostrarGruposConPuntos llamado');
  console.log('puntosManualesActivos:', estado.puntosManualesActivos);
  
  const gruposLista = document.getElementById('gruposLista');
  if (!gruposLista) {
    console.log('ERROR: gruposLista no encontrado');
    return;
  }
  
  if (!estado.equipos.length) {
    console.log('No hay equipos');
    gruposLista.innerHTML = '<p class="muted">No hay equipos registrados</p>';
    return;
  }
  
  if (!estado.puntosManualesActivos) {
    console.log('Puntos manuales desactivados, mostrando mensaje');
    gruposLista.innerHTML = '<p class="muted">Los puntos manuales están desactivados</p>';
    return;
  }
  
  console.log('Mostrando botones de puntos manuales');
  gruposLista.innerHTML = '<h3>Añadir Puntos a Equipos</h3>';
  
  let equiposMostrados = 0;
  
  estado.equipos.forEach((equipo, index) => {
    if (index !== estado.grupoActualIndex) {
      const grupoDiv = document.createElement('div');
      grupoDiv.className = 'grupo-puntos';
      
      grupoDiv.innerHTML = `
        <span>${equipo}: ${estado.scores[index] || 0} puntos</span>
        <div>
          <button class="btn-sumar-punto" data-index="${index}">+1</button>
        </div>
      `;
      
      gruposLista.appendChild(grupoDiv);
      equiposMostrados++;
    }
  });
  
  console.log('Equipos mostrados:', equiposMostrados);
  
  // Agregar event listeners a los botones
  document.querySelectorAll('.btn-sumar-punto').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      console.log('Botón +1 clickeado para equipo:', index);
      sumarPuntosManual(index, 1);
    });
  });
  
  document.querySelectorAll('.btn-sumar-cinco').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const index = parseInt(e.target.dataset.index);
      console.log('Botón +5 clickeado para equipo:', index);
      sumarPuntosManual(index, 5);
    });
  });
}

function togglePuntosManuales() {
  console.log('togglePuntosManuales llamado');
  console.log('Estado antes:', estado.puntosManualesActivos);
  
  estado.puntosManualesActivos = !estado.puntosManualesActivos;
  
  console.log('Estado después:', estado.puntosManualesActivos);
  
  if (els.btnTogglePuntos) {
    console.log('Botón encontrado, actualizando texto...');
    const nuevoTexto = `Puntos Manuales: ${estado.puntosManualesActivos ? 'ON' : 'OFF'}`;
    console.log('Nuevo texto:', nuevoTexto);
    
    els.btnTogglePuntos.textContent = nuevoTexto;
    
    if (estado.puntosManualesActivos) {
      console.log('Removiendo clase off');
      els.btnTogglePuntos.classList.remove('off');
    } else {
      console.log('Añadiendo clase off');
      els.btnTogglePuntos.classList.add('off');
    }
  } else {
    console.log('ERROR: btnTogglePuntos no encontrado en els');
    console.log('els contenido:', els);
  }
  
  // Actualizar modal si está visible
  if (els.modalSiguiente && els.modalSiguiente.style.display === 'block') {
    console.log('Modal visible, actualizando grupos...');
    mostrarGruposConPuntos();
  }
}
function sumarPuntosManual(indexEquipo, puntos) {
  if (indexEquipo >= 0 && indexEquipo < estado.equipos.length && indexEquipo !== estado.grupoActualIndex) {
    actualizarPuntajeEquipo(indexEquipo, puntos);
    
    // Actualizar solo el puntaje mostrado sin recargar todo
    const gruposLista = document.getElementById('gruposLista');
    if (gruposLista) {
      const puntosElements = gruposLista.querySelectorAll('.grupo-puntos span');
      puntosElements.forEach((element, i) => {
        // Encontrar el elemento correcto basado en el índice
        const btn = element.nextElementSibling.querySelector(`button[data-index="${indexEquipo}"]`);
        if (btn) {
          element.textContent = `${estado.equipos[indexEquipo]}: ${estado.scores[indexEquipo] || 0} puntos`;
        }
      });
    }
  }
}

  function abrirModalSiguiente(razon) {
    els.razon.textContent = razon || '';
    const sigNombre = siguienteNombreGrupo();
    els.siguienteGrupoNombre.textContent = sigNombre ? `Siguiente: ${sigNombre}` : '';
    els.modalSiguiente.style.display = 'block';
    if (razon === "Respuesta incorrecta" || razon === "Tiempo agotado") {
         mostrarGruposConPuntos();
      const probabilidad = document.getElementById("posibilidad").style.display = "block";
    } else {
      const probabilidad = document.getElementById("posibilidad").style.display = "none";
    }

  }

  function cerrarModalSiguiente() {
    els.modalSiguiente.style.display = 'none';
  }

  function siguienteNombreGrupo() {
    if (!estado.equipos.length) return '';
    const nextIdx = (estado.grupoActualIndex + 1) % estado.equipos.length;
    return estado.equipos[nextIdx];
  }

function setupCreacionGrupos() {
  // Lee nombre y score inicial del DOM (si ya existe uno por defecto)
  estado.equipos = [];
  estado.scores  = [];
  setTotalScore(); // arranca en 0

  els.btnCrearGrupo?.addEventListener('click', () => {
    const raw = els.inputNombreGrupo.value.trim();
    if (!raw) { alert('Ingresa un nombre'); return; }
    const nombres = raw.split(',').map(s => s.trim()).filter(Boolean);
    nombres.forEach(agregarGrupo);
    els.inputNombreGrupo.value = '';
    if (estado.equipos.length >= 2) {
      els.btnAceptarCreacion.style.display = 'inline-block';
    }
    setTotalScore(); // recalcula con los nuevos equipos
  });

  // Reemplaza esta parte en setupCreacionGrupos():
  els.btnAceptarCreacion?.addEventListener('click', async () => {
    cerrarModalCreacion();
    console.log('[CREACIÓN] Equipos:', estado.equipos, 'Scores:', estado.scores);

    try {
      console.log('[DEBUG] Llamando a API /contar...');
      const det = await fetchJSON(`${API_BASE}/contar`);
      console.log('[DEBUG] Respuesta de /contar:', det);

 // Calcular el total sumando todas las dificultades
// En setupCreacionGrupos(), ajusta el cálculo de rondas totales:
// En setupCreacionGrupos():
const totalPreguntas = (det.FACIL || 0) + (det.MEDIA || 0) + (det.DIFICIL || 0);
// En setupCreacionGrupos():
const RONDAS_TOTALES = Math.min(10, Math.floor(totalPreguntas / estado.equipos.length));

// En setRoundHUD():
els.roundValue.textContent = `${estado.rondaActual} / ${estado.rondasTotales} (Rondas)`;
      estado.planDificultad = [];

      // Distribución proporcional de dificultades
      for (let i = 0; i < RONDAS_TOTALES; i++) {
        if (i < Math.floor(RONDAS_TOTALES * 0.4)) estado.planDificultad.push('FACIL');
        else if (i < Math.floor(RONDAS_TOTALES * 0.75)) estado.planDificultad.push('MEDIA');
        else estado.planDificultad.push('DIFICIL');
      }
      
      console.log('[DEBUG] Plan de dificultad antes de mezclar:', estado.planDificultad);
      
      // Mezclar el array para que no sea predecible
     for (let i = estado.planDificultad.length - 1; i > 0; i--) {
  const j = Math.floor(Math.random() * (i + 1));
  [estado.planDificultad[i], estado.planDificultad[j]] = 
  [estado.planDificultad[j], estado.planDificultad[i]];
}


      console.log('[DEBUG] Plan de dificultad después de mezclar:', estado.planDificultad);

      estado.rondasTotales = RONDAS_TOTALES;
      estado.planIndex = 0;
      estado.rondaActual = 1;
      estado.dificultadActual = estado.planDificultad[0] || 'FACIL';

      console.log('[CREACIÓN] plan=', estado.planDificultad,
                  'rondasTotales=', estado.rondasTotales,
                  'dificultadInicial=', estado.dificultadActual,
                  'planIndex=', estado.planIndex,
                  'rondaActual=', estado.rondaActual);

    } catch (e) {
      console.error('Error al contar detalle', e);
      // Fallback: 20 rondas con distribución equilibrada
      estado.planDificultad = [];
      for (let i = 0; i < 20; i++) {
        if (i < 8) estado.planDificultad.push('FACIL');
        else if (i < 15) estado.planDificultad.push('MEDIA');
        else estado.planDificultad.push('DIFICIL');
      }
      estado.rondasTotales = 20;
      estado.planIndex = 0;
      estado.rondaActual = 1;
      estado.dificultadActual = estado.planDificultad[0];
      
      console.log('[FALLBACK] Usando plan de dificultad de respaldo:', estado.planDificultad);
    }

    setTurnChip();
    setRoundHUD();
    renderLifelineButtons();
    pintarprogreso();
    
    // Debug adicional: verificar el estado completo
    console.log('[DEBUG] Estado completo después de configuración:', {
      rondasTotales: estado.rondasTotales,
      planDificultad: estado.planDificultad,
      planDificultadLength: estado.planDificultad.length,
      planIndex: estado.planIndex,
      rondaActual: estado.rondaActual,
      dificultadActual: estado.dificultadActual
    });
  });
}


async function siguientePregunta() {
  try {
    console.log('[SIGUIENTE] pidiendo pregunta con:',
      { dificultad: estado.dificultadActual, usedIds: estado.usedIds });

    const p = await BatallaAPI.obtenerAleatoria({
      dificultad: estado.dificultadActual,
      usedIds: estado.usedIds,
    });

    console.log('[SIGUIENTE] recibida:',
      { id: p?.id, enunciado: p?.enunciado, opciones: p?.opciones?.length });

    if (!p || !p.id) {
      console.log('No hay más preguntas disponibles en', estado.dificultadActual);
      
      // Intentar con la siguiente dificultad
      const dificultades = ['FACIL', 'MEDIA', 'DIFICIL'];
      const currentIndex = dificultades.indexOf(estado.dificultadActual);
      
      if (currentIndex < dificultades.length - 1) {
        const siguienteDificultad = dificultades[currentIndex + 1];
        console.log('Cambiando a dificultad:', siguienteDificultad);
        estado.dificultadActual = siguienteDificultad;
        estado.usedIds = []; // Reiniciar usedIds para la nueva dificultad
        return siguientePregunta(); // Llamada recursiva
      }
      
      // Si no hay más dificultades, mostrar mensaje
      clearInterval(estado.timerId);
      abrirModalSiguiente('No hay más preguntas disponibles en ninguna dificultad.');
      return;
    }

    estado.usedIds.push(p.id);
    renderPregunta(p);
    iniciarTimer();
  } catch (e) {
    console.error(e);
    abrirModalSiguiente('Error al cargar la pregunta');
  }
}
function obtenerSiguienteDificultad() {
  const dificultades = ['FACIL', 'MEDIA', 'DIFICIL'];
  const currentIndex = dificultades.indexOf(estado.dificultadActual);
  
  if (currentIndex < dificultades.length - 1) {
    return dificultades[currentIndex + 1];
  }
  return null; // No hay más dificultades
}
  async function confirmarRespuesta() {
    if (!estado.selectedOpcionId) return;
    try {
      clearInterval(estado.timerId);
      const { correcta } = await BatallaAPI.validarRespuesta(estado.selectedOpcionId);

      // Feedback visual en el botón seleccionado
      const btnSel = els.options.querySelector(`.option.selected`);
      const fb = btnSel?.querySelector('.option-feedback');
      if (btnSel) btnSel.classList.add(correcta ? 'ok' : 'bad');
      if (fb) fb.classList.add(correcta ? 'ok' : 'bad');

      if (correcta) {
        actualizarPuntajeEquipo(estado.grupoActualIndex, 1);
        console.log('Respuesta correcta, llamando a actualizarPuntajeEquipo');
      }

      // Mostrar modal "siguiente grupo"
    //  let h1 = document.getElementById('siguienteGrupoTitulo');
      //h1.style.display = "none";
      let h2 = document.createElement('h1');
      h2.textContent = correcta ? '¡Bien!' : 'Estudia mas para la proxima';
      abrirModalSiguiente(correcta ? '¡Respuesta correcta!' : 'Respuesta incorrecta');
    } catch (e) {
      console.error(e);
      abrirModalSiguiente('Error al validar la respuesta');
    }
 // En confirmarRespuesta(), modifica el setTimeout:
setTimeout(() => {
  // SOLO ejecutar esta lógica durante el desempate
  if (estado.modoDesempate) {
    const maxScore = Math.max(...estado.scores);
    const equiposConMaxScore = estado.scores.filter(s => s === maxScore).length;
    
    if (equiposConMaxScore === 1) {
      // ¡Tenemos un ganador!
      abrirModalFinal('¡Fin del desempate!');
    } else {
      // Continúa el desempate
      cerrarModalSiguiente();
      siguientePregunta();
    }
  }
}, 2000);
  }

  function pasarPregunta() {
    // Penaliza al equipo actual
    actualizarPuntajeEquipo(estado.grupoActualIndex, -1);
    clearInterval(estado.timerId);
    abrirModalSiguiente('Has pasado la pregunta (-50)');
  }
function abrirModalFinal(mensaje) {
  const modal = document.getElementById("modalFinal");
  const mensajeFinal = document.getElementById("mensajeFinal");
  const btnverResultados = document.getElementById("btnResultados");

  mensajeFinal.textContent = mensaje;
  modal.style.display = "block";
  if (btnverResultados) {
    btnverResultados.addEventListener("click", () => {
      mostrarResultadosFinales();
    });
  }
};
function avanzarRonda() {
  console.log('Avanzando ronda');
  
  // Avanzar al siguiente equipo
  estado.grupoActualIndex = (estado.grupoActualIndex + 1) % estado.equipos.length;
  
  // SOLO si volvemos al primer equipo, avanzamos la ronda
  if (estado.grupoActualIndex === 0) {
    estado.rondaActual += 1;
    estado.planIndex += 1;

    // Verificar si el juego ha terminado
    if (estado.rondaActual > estado.rondasTotales) {
      // PRIMERO verificar empate antes de terminar - ¡SOLO AL FINAL!
      if (verificarYRealizarDesempate()) {
        return true; // Hay desempate, no terminar aún
      }
      abrirModalFinal('¡Fin de la partida!');
      return true;
    }

    estado.dificultadActual = estado.planDificultad[estado.planIndex];
  }
  
  setTurnChip();
  setRoundHUD();
  pintarprogreso();
  return false;
}
  // ---------- Creación de grupos ----------
function agregarGrupo(nombre) {
  const index = estado.equipos.length;

  estado.equipos.push(nombre);
  estado.scores[index] = 0;  
  estado.comodinesEquipos[index] = lifelineDefaults();

  console.log('Nuevo grupo agregado:', nombre, estado.equipos);
 els.btnAceptarCreacion.addEventListener('click', () => {
   estado.grupoActualIndex = 0;
   setTurnChip(); // usa siempre el índice actual
});


  const div = document.createElement('div');
  
  div.className = 'team';
  div.dataset.team = String(index + 1);
  div.innerHTML = `
    <div class="team-avatar" style="background-color: #F44336;">
      ${nombre.charAt(0).toUpperCase()}
    </div>
    <span class="team__name" contenteditable="true" spellcheck="false">${nombre}</span>
    <span class="team__score" id="score${index + 1}">0</span>
  `;
  els.teamsWrap.appendChild(div);


};

const mostrarResultadosFinales = () => {
  console.log("[MOSTRAR RESULTADOS] Iniciando función...");

  const modal = document.getElementById("modalResultados");
  console.log("Modal encontrado:", modal);

  const listaResultados = document.getElementById("listaResultados");
  console.log("Contenedor listaResultados:", listaResultados);

  if (!modal) {
    console.error("❌ No existe #modalResultados en el DOM");
    return;
  }

  if (!listaResultados) {
    console.error("❌ No existe #listaResultados en el DOM");
    return;
  }

  // Limpiar resultados previos
  listaResultados.innerHTML = "";
  console.log("✔ Lista de resultados limpiada");

  if (!estado || !estado.equipos) {
    console.error("❌ No existe 'estado.equipos'");
    return;
  }

  // Pintar resultados dinámicamente
  estado.equipos.forEach((nombre, i) => {
    const score = estado.scores[i] ?? 0;
    console.log(`→ Agregando: ${nombre} con ${score} pts`);

    const div = document.createElement("div");
    div.className = "resultado-item";
    div.innerHTML = `
      <span class="resultado-nombre">${nombre}</span>
      <span class="resultado-puntos">${score} pts</span>
    `;
    listaResultados.appendChild(div);
  });


  modal.style.display = "block";
  console.log("✔ Modal mostrado con resultados");
};
document.querySelectorAll(".close-modal").forEach(btn => {
  btn.addEventListener("click", () => {
    const modal = btn.closest("div[id]"); // busca el contenedor con ID
    if (modal) {
      modal.style.display = "none";
      console.log(`✔ Cerrado modal: #${modal.id}`);
    }
  });
});



const turnoTexto = () =>  {
  let turno = document.getElementById("turntext");
  if (turno && estado.equipos.length > estado.grupoActualIndex) {
    turno.innerHTML = `Turno de: <span style="font-weight: 700;">${estado.equipos[estado.grupoActualIndex]}</span>`;
  }
};

function comodinDisponible(key) {
  const teamIndex = estado.grupoActualIndex;
  const pack = estado.comodinesEquipos[teamIndex] || lifelineDefaults();
  return !!pack[key];
}

function desactivarLifeline(key) {
  const teamIndex = estado.grupoActualIndex;
  if (!estado.comodinesEquipos[teamIndex]) {
    estado.comodinesEquipos[teamIndex] = lifelineDefaults();
  }
  estado.comodinesEquipos[teamIndex][key] = false;
  renderLifelineButtons(); // refresca UI
}

function renderLifelineButtons() {
  const map = { '5050': 'cincuenta', 'public': 'publico', 'bible': 'bible', 'prophet': 'profeta' };
  const st = estado.comodinesEquipos[estado.grupoActualIndex] || lifelineDefaults();

  Object.entries(map).forEach(([dataAttr, key]) => {
    const btn = document.querySelector(`.lifeline[data-life="${dataAttr}"]`);
    if (!btn) return;
    const available = !!st[key];
    btn.disabled = !available;
    btn.setAttribute('aria-pressed', available ? 'false' : 'true');
  });
}

const pintarprogreso = () => {
  let porcentaje = (estado.rondaActual / estado.rondasTotales) * 100;
  els.barraProgreso.style.width = `${porcentaje}%`;
};



  function setupCountdownInicial() {
    // animación previa de 3..1 usando #tiempoInicial
    function mostrarCuenta(callback) {
      const cont = els.tiempoInicial;
      const val = els.tiempoInicialValor;
      let i = 3;
      cont.style.display = 'block';
      val.textContent = i;
      const id = setInterval(() => {
        i -= 1;
        if (i <= 0) {
          clearInterval(id);
          cont.style.display = 'none';
          callback?.();
        } else {
          val.textContent = i;
        }
      }, 1000);
    }
    return mostrarCuenta;
  }

  // ---------- Wire events ----------

  document.addEventListener('DOMContentLoaded', () => {
  const mostrarIndividual = localStorage.getItem("mostrarI");
  const divIndividual = document.getElementById("JuegoIndividual");
  const divCooperativo = document.getElementById("JuegoCooperativo");

  if (mostrarIndividual === "true") {
    divIndividual.style.display = "block";
    divCooperativo.style.display = "none";
  } else {
    divIndividual.style.display = "none";
    divCooperativo.style.display = "block";
  }
els.interrogante.addEventListener('click', () => {
  const modal = document.getElementById("modalAyuda");
  modal.style.display = "block";
})
document.querySelector('.lifeline[data-life="5050"]')?.addEventListener('click', usar5050);
document.querySelector('.lifeline[data-life="public"]')?.addEventListener('click', usarPublico);
document.querySelector('.lifeline[data-life="bible"]')?.addEventListener('click', usarReferencia);
document.querySelector('.lifeline[data-life="prophet"]')?.addEventListener('click', usarProfeta);
    setupCreacionGrupos();
    els.contCreacionGrupos.style.display = 'block';
    els.panelquestion.style.display = 'none';
    // Selección de opciones (delegado)
    els.options?.addEventListener('click', (e) => {
      const btn = e.target.closest('.option.neon-option');
      if (!btn) return;
      seleccionarOpcion(btn);
    });
    els.siteMain.style.display = 'none';
  //  els.siteHeader.style.display = 'none';
 
    els.btnConfirm?.addEventListener('click', confirmarRespuesta);
    els.btnPass?.addEventListener('click', pasarPregunta);

    els.btnSiguienteGrupo?.addEventListener('click', async () => {
  try {
    pintarprogreso();
    cerrarModalSiguiente();
    clearInterval(estado.timerId);
    limpiarSeleccionOpciones();
    turnoTexto(estado.equipos);
    const fin = avanzarRonda();   
    if (fin) return;            

    await siguientePregunta();
  } catch (e) {
    console.error(e);
  }

    });

    // Iniciar ronda
    const showCountdown = setupCountdownInicial();
    els.btnStart?.addEventListener('click', () => {
      showCountdown(async () => {
        // Oculta el menú si lo tienes visible y muestra el tablero
        els.qText.style.display = 'block';
        els.comodin.style.display = 'block';
        els.panelquestion.style.display = 'block';
        console.log('Iniciando ronda...');
        $('containerMenu')?.classList?.add('hidden');
        await siguientePregunta();
      });
    }, { once: true });

    // Sonido ON/OFF (placeholder visual)
    els.btnMute?.addEventListener('click', () => {
      const on = els.btnMute.textContent.includes('ON');
      els.btnMute.textContent = `Sonido: ${on ? 'OFF' : 'ON'}`;
    });
    if (els.btnTogglePuntos) {
  console.log('Configurando botón de puntos manuales...');
  els.btnTogglePuntos.addEventListener('click', togglePuntosManuales);
  
  // Establecer estado inicial del botón
  els.btnTogglePuntos.textContent = `Puntos Manuales: ${estado.puntosManualesActivos ? 'ON' : 'OFF'}`;
  if (!estado.puntosManualesActivos) {
    els.btnTogglePuntos.classList.add('off');
  }
} else {
  console.log('ERROR: Botón btnTogglePuntos no encontrado');
}
  });
})();


 
  
function avanzarTurno() {
  // Verificación de depuración
  console.log('Plan de dificultad:', estado.planDificultad, 'Longitud:', estado.planDificultad.length);
  console.log('Ronda actual:', estado.rondaActual, 'Rondas totales:', estado.rondasTotales);

  // Si no hay plan de dificultad, no avanzar
  if (!estado.planDificultad.length) return false;

  // Avanzar al siguiente equipo
  estado.grupoActualIndex = (estado.grupoActualIndex + 1) % estado.equipos.length;

  // Avanzar a la siguiente ronda si todos los equipos han jugado
  if (estado.grupoActualIndex === 0) {
    estado.rondaActual++;

    // Verificar si el juego ha terminado
    if (estado.rondaActual > estado.rondasTotales) {
      abrirmodalFinal("¡Juego terminado!");
      return true; // Indica que el juego ha terminado
    }

    // Avanzar a la siguiente dificultad según el plan
    estado.planIndex++;
    if (estado.planIndex < estado.planDificultad.length) {
      estado.dificultadActual = estado.planDificultad[estado.planIndex];
    }
  }

  // Actualizar la interfaz
  setTurnChip();
  setRoundHUD();
  pintarprogreso();
  mostrarGruposConPuntos();

  return false; // El juego continúa
}

function iniciarTimer() {
  clearInterval(estado.timerId);
  estado.tiempoRestante = estado.tiempoPorNivel[estado.dificultadActual] || 30;
  setTimerLabel();
  els.hudValue.textContent = estado.tiempoRestante;

  estado.timerId = setInterval(() => {
    estado.tiempoRestante -= 1;
    els.hudValue.textContent = estado.tiempoRestante;
    if (estado.tiempoRestante <= 0) {
      clearInterval(estado.timerId);
      // tiempo agotado: mostrar modal de siguiente grupo
      abrirModalSiguiente('Se acabó el tiempo');
      actualizarPuntajeEquipo(estado.grupoActualIndex, -1);
      
      // Aquí también deberías avanzar el turno automáticamente después de un tiempo
      // o dejar que el usuario haga click en "Siguiente"
    }
  }, 1000);
}