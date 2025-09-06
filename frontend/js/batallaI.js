(function () {
  console.log('Iniciando juego individual...');
  const API_BASE = 'http://localhost:3000/api/batalla/batalla';

  // ---------- Fetch helpers ----------
  async function fetchJSON(url, options = {}) {
    console.log('Fetching:', url);
    try {
      const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
      if (!res.ok) {
        let msg = `HTTP ${res.status}`;
        try { 
          const err = await res.json(); 
          if (err?.error) msg = err.error; 
        } catch {}
        throw new Error(msg);
      }
      return res.json();
    } catch (error) {
      console.error('Error en fetchJSON:', error);
      throw error;
    }
  }

  const D_KEYS = ['FACIL','MEDIA','DIFICIL'];
  const BatallaAPI = {
    async obtenerAleatoria({ dificultad, categoria, usedIds = [] }) {
      console.log('Obteniendo pregunta aleatoria:', { dificultad, usedIds });
      const q = new URLSearchParams({
        ...(dificultad ? { dificultad } : {}),
        ...(categoria ? { categoria } : {}),
        ...(usedIds.length ? { usedIds: usedIds.join(',') } : {}),
      });
      return fetchJSON(`${API_BASE}/aleatoria?${q.toString()}`);
    },

    async validarRespuesta(opcionId) {
      console.log('Validando respuesta:', opcionId);
      return fetchJSON(`${API_BASE}/validar`, {
        method: 'POST',
        body: JSON.stringify({ opcionId }),
      });
    },

    async contar({ dificultad, categoria } = {}) {
      console.log('Contando preguntas:', { dificultad, categoria });
      const q = new URLSearchParams({
        ...(dificultad ? { dificultad } : {}),
        ...(categoria ? { categoria } : {}),
      });
      const url = `${API_BASE}/contar?${q.toString()}`;
      console.log('[CONTAR][REQ]', url);

      try {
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
      } catch (error) {
        console.error('Error al contar preguntas:', error);
        return 5; // Valor por defecto
      }
    }
  };

  // ---------- Estado ----------
  const estado = {
    score: 0,
    tiempoPorNivel: { FACIL: 30, MEDIA: 25, DIFICIL: 20 },
    dificultadActual: 'FACIL',
    usedIds: [],
    rondaActual: 1,
    rondasTotales: 5,
    selectedOpcionId: null,
    preguntaActual: null,
    timerId: null,
    tiempoRestante: 30,
    comodines: {
      cincuenta: true,
      publico: true,
      bible: true,
      profeta: true
    },
    planDificultad: [],
    planIndex: 0,
    correctIndexCache: null
  };

  // ---------- Utils / DOM ----------
  const $ = (id) => {
    const element = document.getElementById(id);
    if (!element) console.warn('Elemento no encontrado:', id);
    return element;
  };
  
  const els = {
    siteMain: $('site-main-individual'),
    btnStart: $('btnStart-individual'),
    btnMute: $('btnMute-individual'),
    btnInicio: $('btnInicio-individual'),
    roundValue: $('roundValue-individual'),
    hudTimerBox: $('hud__timer-individual'),
    hudLabel: $('hud__label-individual'),
    hudValue: $('hud__value-individual'),
    totalScore: $('totalScore-individual'),
    progreso: $('progreso-individual'),
    barraProgreso: $('barraprogreso-individual'),
    panelquestion: $('questionpanelindividual'),
    qNumber: $('qNumber-individual'),
    qText: $('qText-individual'),
    options: $('options-individual'),
    btnPass: $('btnPass-individual'),
    btnConfirm: $('btnConfirm-individual'),
    refBiblica: $('refBiblica-individual'),
    tiempoInicial: $('tiempoInicial-individual'),
    tiempoInicialValor: $('tiempoInicialValor-individual'),
    modalSiguiente: $('siguientePregunta-individual'),
    razon: $('razon-individual'),
    siguienteGrupoNombre: $('siguientePreguntaTexto-individual'),
    btnSiguienteGrupo: $('btnSiguientePregunta-individual'),
    modalFinal: $('modalFinal-individual'),
    mensajeFinal: $('mensajeFinal-individual'),
    btnResultados: $('btnResultados-individual'),
    modalResultados: $('modalResultados-individual'),
    listaResultados: $('listaResultados-individual'),
    btnCerrarResultados: $('btnCerrarResultados-individual')
  };

  console.log('Elementos cargados:', els);

  // ---------- Modal de Comodines ----------
  const modalEl = document.getElementById('lifelineModal-individual');
  const modalTitleEl = document.getElementById('modalTitle-individual');
  const modalContentEl = document.getElementById('modalContent-individual');
  
  if (modalEl) {
    modalEl.querySelector('.close-modal')?.addEventListener('click', () => {
      modalEl.style.display = 'none';
    });
  } else {
    console.warn('Modal de comodines no encontrado');
  }

  function abrirModalComodin(titulo, html) {
    if (!modalEl) return;
    modalTitleEl.textContent = titulo;
    modalContentEl.innerHTML = html;
    modalEl.style.display = 'block';
  }

  // ---------- Funciones auxiliares ----------
  function getOptionButtons() {
    const buttons = [...els.options.querySelectorAll('.option.neon-option')].filter(b => b.style.display !== 'none');
    console.log('Botones de opciones encontrados:', buttons.length);
    return buttons;
  }

  function setTotalScore() {
    console.log('Actualizando puntaje:', estado.score);
    els.totalScore.textContent = String(estado.score);
  }

  function actualizarPuntaje(delta) {
    console.log('Actualizando puntaje con delta:', delta);
    estado.score = Math.max(0, estado.score + Number(delta || 0));
    setTotalScore();
  }

  async function obtenerIndiceCorrecto() {
    if (estado.correctIndexCache !== null) {
      console.log('Índice correcto en caché:', estado.correctIndexCache);
      return estado.correctIndexCache;
    }

    const btns = getOptionButtons();
    for (let i = 0; i < btns.length; i++) {
      const opcionId = btns[i].dataset.opcionId;
      if (!opcionId) continue;
      try {
        console.log('Validando opción:', opcionId);
        const { correcta } = await BatallaAPI.validarRespuesta(opcionId);
        if (correcta) {
          estado.correctIndexCache = i;
          console.log('Índice correcto encontrado:', i);
          return i;
        }
      } catch (e) {
        console.error('Error validando respuesta:', e);
      }
    }
    console.log('No se encontró índice correcto');
    return null;
  }

  function setRoundHUD() {
    console.log('Actualizando HUD de ronda:', estado.rondaActual, '/', estado.rondasTotales);
    els.roundValue.textContent = `${estado.rondaActual} / ${estado.rondasTotales}`;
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
// ---------- Comodines ----------
async function usar5050Individual() {
  console.log('Usando comodín 50/50 individual');
  if (!estado.comodines.cincuenta) {
    console.log('Comodín 50/50 no disponible');
    return;
  }
  
  const btns = getOptionButtons();
  if (btns.length < 3) { 
    estado.comodines.cincuenta = false;
    actualizarBotonesComodines();
    console.log('No hay suficientes opciones para 50/50');
    return; 
  }

  const correctIdx = await obtenerIndiceCorrecto();
  if (correctIdx == null) { 
    abrirModalComodin('50/50', '<p>No disponible para esta pregunta.</p>'); 
    return; 
  }

  const indices = btns.map((_, i) => i).filter(i => i !== correctIdx);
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

  estado.comodines.cincuenta = false;
  actualizarBotonesComodines();
  console.log('Comodín 50/50 utilizado');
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

async function usarPublicoIndividual() {
  console.log('Usando comodín público individual');
  if (!estado.comodines.publico) {
    console.log('Comodín público no disponible');
    return;
  }
  
  const btns = getOptionButtons();
  const correctIdx = await obtenerIndiceCorrecto();
  if (correctIdx == null) { 
    abrirModalComodin('Público', '<p>No disponible para esta pregunta.</p>'); 
    return; 
  }

  const porcentajes = generarEncuesta(btns.length, correctIdx);
  const letras = ['A','B','C','D','E','F'];
  const filas = porcentajes.map((p, i) => `
    <div class="poll-row" style="display:flex;align-items:center;gap:10px;margin:10px 0;">
      <div class="poll-label" style="width:26px;text-align:right;font-weight:700;">${letras[i]}</div>
      <div class="poll-bar-wrap" style="flex:1;background:rgba(255,255,255,.08;border-radius:999px;overflow:hidden;height:14px;">
        <div class="poll-bar" style="height:100%;width:${p}%"></div>
      </div>
      <div class="poll-val" style="width:48px;text-align:right;">${p}%</div>
    </div>`).join('');

  abrirModalComodin('Ayuda del público', filas);
  estado.comodines.publico = false;
  actualizarBotonesComodines();
  console.log('Comodín público utilizado');
}

function usarReferenciaIndividual() {
  console.log('Usando comodín referencia individual');
  if (!estado.comodines.bible) {
    console.log('Comodín referencia no disponible');
    return;
  }
  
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
  estado.comodines.bible = false;
  actualizarBotonesComodines();
  console.log('Comodín referencia utilizado');
}

async function usarProfetaIndividual() {
  console.log('Usando comodín profeta individual');
  if (!estado.comodines.profeta) {
    console.log('Comodín profeta no disponible');
    return;
  }

  const p = estado.preguntaActual || {};
  let pista = (p.pista || '').trim();

  if (!pista) {
    const btns = getOptionButtons();
    const correctIdx = await obtenerIndiceCorrecto();
    if (correctIdx != null) {
      const txt = btns[correctIdx].querySelector('.option__text')?.textContent?.trim() || '';
      if (txt) pista = `Pista: empieza con "${txt[0]}".`;
    }
  }
  if (!pista) pista = 'No hay pista disponible para esta pregunta.';

  abrirModalComodin('Mensaje del Profeta', `<p style="line-height:1.6">${pista}</p>`);
  estado.comodines.profeta = false;
  actualizarBotonesComodines();
  console.log('Comodín profeta utilizado');
}

function actualizarBotonesComodines() {
  console.log('Actualizando botones de comodines');
  const comodinesMap = {
    '5050-individual': 'cincuenta',
    'public-individual': 'publico',
    'bible-individual': 'bible',
    'prophet-individual': 'profeta'
  };

  Object.entries(comodinesMap).forEach(([dataAttr, key]) => {
    const btn = document.querySelector(`.lifeline[data-life="${dataAttr}"]`);
    if (!btn) {
      console.warn('Botón de comodín no encontrado:', dataAttr);
      return;
    }
    const disponible = estado.comodines[key];
    btn.disabled = !disponible;
    btn.setAttribute('aria-pressed', disponible ? 'false' : 'true');
  });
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
  console.log('Referencia bíblica establecida:', els.refBiblica.textContent);
}
  function limpiarSeleccionOpciones() {
    console.log('Limpiando selección de opciones');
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
    console.log('Renderizando pregunta:', p);
    estado.correctIndexCache = null;
    estado.preguntaActual = p;
    els.qText.textContent = p.enunciado;
    els.qNumber.textContent = `Pregunta ${estado.rondaActual}`;
    setRefBiblica(p);

    const optionButtons = [...els.options.querySelectorAll('.option.neon-option')];
    limpiarSeleccionOpciones();
    optionButtons.forEach((btn, i) => {
      const op = p.opciones[i];
      if (!op) return;
      btn.dataset.opcionId = op.id;
      const textSpan = btn.querySelector('.option__text');
      if (textSpan) textSpan.textContent = op.texto;
      btn.style.display = '';
    });

    for (let i = p.opciones.length; i < 4; i++) {
      const btn = optionButtons[i];
      if (btn) btn.style.display = 'none';
    }
  }

  function seleccionarOpcion(btn) {
    console.log('Opción seleccionada:', btn.dataset.option);
    limpiarSeleccionOpciones();
    btn.setAttribute('aria-checked', 'true');
    btn.classList.add('selected');
    estado.selectedOpcionId = btn.dataset.opcionId || null;
    els.btnConfirm.disabled = !estado.selectedOpcionId;
  }

  function iniciarTimer() {
    console.log('Iniciando timer');
    clearInterval(estado.timerId);
    estado.tiempoRestante = estado.tiempoPorNivel[estado.dificultadActual] || 30;
    setTimerLabel();
    els.hudValue.textContent = estado.tiempoRestante;

    estado.timerId = setInterval(() => {
      estado.tiempoRestante -= 1;
      els.hudValue.textContent = estado.tiempoRestante;
      if (estado.tiempoRestante <= 0) {
        clearInterval(estado.timerId);
        abrirModalSiguiente('Se acabó el tiempo');
        actualizarPuntaje(-1);
      }
    }, 1000);
  }

  function abrirModalSiguiente(razon) {
    console.log('Abriendo modal siguiente:', razon);
    els.razon.textContent = razon || '';
    els.siguienteGrupoNombre.textContent = 'Siguiente pregunta';
    els.modalSiguiente.style.display = 'block';
    if (razon === "Respuesta incorrecta" || razon === "Tiempo agotado") {
         mostrarGruposConPuntos();
      const probabilidad = document.getElementById("posibilidad").style.display = "block";
    } else {
      const probabilidad = document.getElementById("posibilidad").style.display = "none";
    }
  }

  function cerrarModalSiguiente() {
    console.log('Cerrando modal siguiente');
    els.modalSiguiente.style.display = 'none';
  }

  function avanzarRonda() {
    console.log('Avanzando ronda');
    estado.rondaActual += 1;
    estado.planIndex += 1;

    if (estado.planIndex >= estado.planDificultad.length) {
      setRoundHUD();
      abrirModalFinal('¡Fin de la partida!');
      return true;
    }

    estado.dificultadActual = estado.planDificultad[estado.planIndex];
    setRoundHUD();
    return false;
  }

  // Reemplaza la función siguientePregunta con esta versión mejorada:

async function siguientePregunta() {
  console.log('Solicitando siguiente pregunta');
  try {
    const p = await BatallaAPI.obtenerAleatoria({
      dificultad: estado.dificultadActual,
      usedIds: estado.usedIds,
    });

    console.log('Pregunta recibida:', p);

    if (!p || !p.id) {
      console.log('No hay más preguntas disponibles en', estado.dificultadActual);
      
      // Intentar con la siguiente dificultad
      const siguienteDificultad = obtenerSiguienteDificultad();
      if (siguienteDificultad) {
        estado.dificultadActual = siguienteDificultad;
        estado.usedIds = []; // Reiniciar usedIds para la nueva dificultad
        console.log('Cambiando a dificultad:', estado.dificultadActual);
        return siguientePregunta(); // Llamada recursiva
      }
      
      // Si no hay más dificultades, mostrar mensaje final
      clearInterval(estado.timerId);
      abrirModalSiguiente('No hay más preguntas disponibles');
      return;
    }

    estado.usedIds.push(p.id);
    renderPregunta(p);
    iniciarTimer();
  } catch (e) {
    console.error('Error al cargar pregunta:', e);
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
    console.log('Confirmando respuesta:', estado.selectedOpcionId);
    if (!estado.selectedOpcionId) return;
    try {
      clearInterval(estado.timerId);
      const { correcta } = await BatallaAPI.validarRespuesta(estado.selectedOpcionId);
      console.log('Respuesta correcta:', correcta);

      const btnSel = els.options.querySelector(`.option.selected`);
      const fb = btnSel?.querySelector('.option-feedback');
      if (btnSel) btnSel.classList.add(correcta ? 'ok' : 'bad');
      if (fb) fb.classList.add(correcta ? 'ok' : 'bad');

      if (correcta) {
        actualizarPuntaje(1);
      } else {
        actualizarPuntaje(-1);
      }

      abrirModalSiguiente(correcta ? '¡Respuesta correcta!' : 'Respuesta incorrecta');
    } catch (e) {
      console.error('Error al validar respuesta:', e);
      //abrirModalSiguiente('Error al validar la respuesta');
    }
  }

  function pasarPregunta() {
    console.log('Pasando pregunta');
    actualizarPuntaje(-1);
    clearInterval(estado.timerId);
    abrirModalSiguiente('Has pasado la pregunta (-1 punto)');
  }

  function abrirModalFinal(mensaje) {
    console.log('Abriendo modal final:', mensaje);
    els.mensajeFinal.textContent = mensaje;
    els.modalFinal.style.display = 'block';
  }

  function mostrarResultadosFinales() {
    console.log('Mostrando resultados finales');
    const listaResultados = els.listaResultados;
    if (!listaResultados) return;

    listaResultados.innerHTML = `
      <div class="resultado-item">
        <span class="resultado-nombre">Jugador</span>
        <span class="resultado-puntos">${estado.score} pts</span>
      </div>
    `;

    els.modalResultados.style.display = 'block';
  }

  function pintarprogreso() {
    const porcentaje = (estado.rondaActual / estado.rondasTotales) * 100;
    console.log('Pintando progreso:', porcentaje + '%');
    els.barraProgreso.style.width = `${porcentaje}%`;
  }

 // Reemplaza la función iniciarJuegoIndividual con esta versión:

async function iniciarJuegoIndividual() {
  console.log('Iniciando juego individual');
  try {
    const conteoPreguntas = await BatallaAPI.contar();
    console.log('Conteo de preguntas por dificultad:', conteoPreguntas);

    // 👇 Configuración
    const MAX_RONDAS = 20; // límite máximo de rondas
     const totalRondas = Math.min(conteoPreguntas > 0 ? conteoPreguntas : 5, MAX_RONDAS);

     // Crear plan de dificultad
    let plan = [];
    for (let i = 0; i < totalRondas; i++) {
      if (i % 3 === 0) plan.push('FACIL');
      else if (i % 3 === 1) plan.push('MEDIA');
      else plan.push('DIFICIL');
    }

    // Revolver el plan de rondas
    estado.planDificultad = mezclarArray(plan);

    estado.rondasTotales = estado.planDificultad.length;
    estado.planIndex = 0;
    estado.rondaActual = 1;
    estado.dificultadActual = estado.planDificultad[0] || 'FACIL';

    console.log('Plan de juego:', estado.planDificultad);
    setRoundHUD();
    actualizarBotonesComodines();
    pintarprogreso();
  } catch (error) {
    console.error('Error al iniciar juego individual:', error);
  }
}

// 👉 Función para mezclar un array aleatoriamente
function mezclarArray(array) {
  return array
    .map(value => ({ value, sort: Math.random() }))
    .sort((a, b) => a.sort - b.sort)
    .map(({ value }) => value);
}



  function setupCountdownInicial() {
    console.log('Configurando cuenta regresiva inicial');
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

  // ---------- Eventos ----------
  document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado - Configurando eventos');
    
    // Configurar eventos de comodines
    document.querySelector('.lifeline[data-life="5050-individual"]')?.addEventListener('click', usar5050Individual);
    document.querySelector('.lifeline[data-life="public-individual"]')?.addEventListener('click', usarPublicoIndividual);
    document.querySelector('.lifeline[data-life="bible-individual"]')?.addEventListener('click', usarReferenciaIndividual);
    document.querySelector('.lifeline[data-life="prophet-individual"]')?.addEventListener('click', usarProfetaIndividual);

    //Activacion o no de puntos manuales
     if (els.btnTogglePuntos) {
    console.log('Botón togglePuntos encontrado, añadiendo event listener');
    els.btnTogglePuntos.addEventListener('click', togglePuntosManuales);
    
    // Establecer estado inicial del botón
    const textoInicial = `Puntos Manuales: ${estado.puntosManualesActivos ? 'ON' : 'OFF'}`;
    console.log('Texto inicial del botón:', textoInicial);
    
    els.btnTogglePuntos.textContent = textoInicial;
    
    if (!estado.puntosManualesActivos) {
      console.log('Añadiendo clase off inicial');
      els.btnTogglePuntos.classList.add('off');
    } else {
      console.log('Removiendo clase off inicial');
      els.btnTogglePuntos.classList.remove('off');
    }
  } else {
    console.log('ERROR: Botón togglePuntos no encontrado en el DOM');
    // Intentar encontrarlo directamente
    const btn = document.getElementById('btnTogglePuntos');
    if (btn) {
      console.log('Botón encontrado directamente por ID, añadiendo a els');
      els.btnTogglePuntos = btn;
      btn.addEventListener('click', togglePuntosManuales);
    } else {
      console.log('ERROR: Botón con ID btnTogglePuntos no existe en el HTML');
    }
  }
    // Configurar eventos de opciones
    if (els.options) {
      els.options.addEventListener('click', (e) => {
        const btn = e.target.closest('.option.neon-option');
        if (!btn) return;
        seleccionarOpcion(btn);
      });
    } else {
      console.error('Options container not found');
    }

  

    // Configurar botones de acción
    if (els.btnConfirm) {
      els.btnConfirm.addEventListener('click', confirmarRespuesta);
    } else {
      console.error('Confirm button not found');
    }
    
    if (els.btnPass) {
      els.btnPass.addEventListener('click', pasarPregunta);
    } else {
      console.error('Pass button not found');
    }

    // Configurar botón de siguiente pregunta
    if (els.btnSiguienteGrupo) {
      els.btnSiguienteGrupo.addEventListener('click', async () => {
        pintarprogreso();
        cerrarModalSiguiente();
        clearInterval(estado.timerId);
        limpiarSeleccionOpciones();
        
        const fin = avanzarRonda();
        if (fin) return;

        await siguientePregunta();
      });
    } else {
      console.error('Next question button not found');
    }

    // Configurar botón de resultados
    if (els.btnResultados) {
      els.btnResultados.addEventListener('click', mostrarResultadosFinales);
    } else {
      console.error('Results button not found');
    }
    
    // Configurar botón de cerrar resultados
    if (els.btnCerrarResultados) {
      els.btnCerrarResultados.addEventListener('click', () => {
        els.modalResultados.style.display = 'none';
      });
    } else {
      console.error('Close results button not found');
    }

    // Configurar cuenta regresiva inicial
    const showCountdown = setupCountdownInicial();
    if (els.btnStart) {
      els.btnStart.addEventListener('click', () => {
        console.log('Botón iniciar clickeado');
        showCountdown(async () => {
          await siguientePregunta();
             
       
        });
        const titulo = document.getElementById('comodines-title').style.display = 'block';
        const btn = document.getElementById('lifelines-individual').style.display = 'grid';
        els.panelquestion.style.display = 'block';
      }, { once: true });
    } else {
      console.error('Start button not found');
    }

    // Configurar mute
    if (els.btnMute) {
      els.btnMute.addEventListener('click', () => {
        const on = els.btnMute.textContent.includes('ON');
        els.btnMute.textContent = `Sonido: ${on ? 'OFF' : 'ON'}`;
      });
    } else {
      console.error('Mute button not found');
    }

    // Iniciar el juego individual
    console.log('Iniciando juego...');
    iniciarJuegoIndividual();
  });
})();