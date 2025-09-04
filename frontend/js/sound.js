(function () {
  class SoundManager {
    constructor() {
      this.enabled = true;
      this.buffers = {};
      this._unlocked = false;
    }
    preload(map) {
      Object.entries(map).forEach(([key, src]) => {
        const audio = new Audio(src);
        audio.preload = 'auto';
        this.buffers[key] = audio;
      });
    }
    // Necesario para políticas de autoplay en móviles/navegadores
    unlockOnFirstGesture() {
      if (this._unlocked) return;
      const tryPlay = () => {
        const a = new Audio();
        a.play().catch(()=>{}).finally(() => {
          this._unlocked = true;
          document.removeEventListener('click', tryPlay);
          document.removeEventListener('touchstart', tryPlay);
          document.removeEventListener('keydown', tryPlay);
        });
      };
      document.addEventListener('click', tryPlay, { once: true });
      document.addEventListener('touchstart', tryPlay, { once: true });
      document.addEventListener('keydown', tryPlay, { once: true });
    }
    play(key) {
      if (!this.enabled) return;
      const a = this.buffers[key];
      if (!a) return;
      const inst = a.cloneNode(); // permitir solape
      inst.currentTime = 0;
      inst.play().catch(()=>{});
    }
    mute(flag) { this.enabled = !flag; }
  }

  // Exponer global
  window.SFX = new SoundManager();

  // Config por defecto: cambia rutas a tu estructura
  SFX.preload({
    win:  '../sounds/win.mp3',
    lose: '../sounds/lose.mp3',
    ok:   '../sounds/correct.mp3',
    bad:  '../sounds/wrong.mp3',
    tick: '../sounds/tick.mp3',
    start: '../sounds/start.mp3' 
  });

  // Desbloqueo en el primer gesto del usuario
  SFX.unlockOnFirstGesture();
})();