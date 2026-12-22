// Motor de sonido del temporizador — SOLO señales (campanas, alarmas, timbres).
// Nunca voz: las combinaciones se leen en pantalla, no se escuchan.
//
// Cada señal tiene un timbre deliberadamente distinto para que sea
// inconfundible aunque estés reventado en el saco o con música de gimnasio:
//   · bell          → campana de boxeo (inicio/fin de asalto). Resonante y larga.
//   · tenSeconds    → "clac-clac-clac" de madera (faltan 10 s), como en el ring.
//   · accelerate    → alarma ascendente rápida (¡acelera!). Aguda y urgente.
//   · easeOff       → dos tonos graves descendentes (vuelve al ritmo). Calmada.
//   · warn          → tic corto y seco (cuenta atrás final). Mínimo.
//   · restStart     → doble campana suave (empieza el descanso).
//   · finish        → triple campana (fin de la sesión).
//   · pause/resume  → dos tonos que bajan / suben. Pareja espejo.
//
// Todo se genera por código con Web Audio: cero archivos, cero red.
//
// FIABILIDAD DEL AUDIO (crítico en móvil): los navegadores bloquean el audio
// hasta que el usuario interactúa con la página, y iOS Safari exige que el
// AudioContext se cree/reanude DENTRO del gesto. Por eso:
//   1. Exportamos UNA instancia compartida (`timerSounds`) y la desbloqueamos
//      en el propio onClick de "Empezar" (ver page.tsx), no en un efecto.
//   2. `armTimerAudio()` engancha un listener global de un solo uso para
//      desbloquear en cuanto el usuario toque cualquier parte del temporizador.
//   3. `unlock()` reproduce un buffer silencioso para "cebar" iOS.
// Todo pasa por un GainNode maestro + compresor para sonar ALTO sin saturar.

type Ctor = typeof AudioContext;

/**
 * El interruptor de silencio del iPhone apaga el audio web.
 *
 * Es LA razón de que el temporizador "no suene" en un móvil donde todo lo demás
 * funciona: con la palanquita lateral en silencio, iOS manda el audio de la web
 * a la categoría "ambient", y ambient no suena. No hay error, no hay excepción,
 * no hay nada que se pueda detectar desde el código: simplemente no se oye.
 *
 * `navigator.audioSession` (Safari 16.4+) permite pedir la categoría
 * "playback" — la misma que usa un reproductor de música — y esa SÍ ignora el
 * interruptor. Es exactamente lo que queremos: una campana de asalto tiene que
 * sonar como suena una alarma, no como suena un vídeo de una web.
 *
 * Donde no existe la API, no pasa nada: se ignora.
 */
function pedirCategoriaPlayback(): void {
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } };
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch { /* la API no está o el navegador no la permite */ }
}
/** En pausa: por el navegador («suspended») o, en iPhone, porque entró una
 *  llamada o Siri («interrupted»). De los dos se sale igual. */
const dormido = (ctx: AudioContext) => ctx.state !== 'running' && ctx.state !== 'closed';
type Wave = 'sine' | 'square' | 'sawtooth' | 'triangle';

export class TimerSounds {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  /** Ruido blanco de medio segundo, creado una vez: el golpe del martillo y la madera. */
  private noise: AudioBuffer | null = null;
  muted = false;

  constructor(muted = false) {
    this.muted = muted;
  }

  /** Crea/reanuda el AudioContext. DEBE llamarse dentro de un gesto del usuario. */
  unlock() {
    try {
      // Antes de crear el contexto: la categoría se aplica a lo que venga
      // después, así que pedirla luego no serviría de nada.
      pedirCategoriaPlayback();
      if (!this.ctx) {
        const C = window.AudioContext
          || (window as unknown as { webkitAudioContext: Ctor }).webkitAudioContext;
        if (!C) return;
        this.ctx = new C();
        // Cadena maestra: ganancia ALTA + compresor para sonar fuerte y claro
        // por encima de la música del gimnasio, sin distorsionar en los picos.
        const master = this.ctx.createGain();
        master.gain.value = 2.2;
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 10;
        comp.ratio.value = 14;
        comp.attack.value = 0.002;
        comp.release.value = 0.16;
        master.connect(comp);
        comp.connect(this.ctx.destination);
        this.master = master;
      }
      if (dormido(this.ctx)) void this.ctx.resume().catch(() => {});
      // Ceba iOS: un buffer de 1 muestra reproducido dentro del gesto "abre" el audio.
      const buf = this.ctx.createBuffer(1, 1, 22050);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.connect(this.ctx.destination);
      src.start(0);
    } catch { /* el navegador puede no permitirlo aún */ }
  }

  /**
   * Reanuda el contexto si el sistema lo ha suspendido por su cuenta.
   *
   * Pasa constantemente en el móvil: te sales a mirar un mensaje, vuelves, y el
   * contexto se ha quedado en "suspended". Como el temporizador corre solo, sin
   * que nadie toque la pantalla, NADA lo vuelve a despertar — y el resto de la
   * sesión transcurre en silencio absoluto aunque todo lo demás siga bien.
   *
   * Por eso se llama desde el propio bucle del temporizador: es el único sitio
   * que se ejecuta mientras la sesión corre sin que el usuario haga nada.
   */
  keepAlive(): void {
    if (this.muted || !this.ctx) return;
    if (dormido(this.ctx)) {
      try { void this.ctx.resume().catch(() => {}); } catch { /* se reintentará al siguiente tic */ }
    }
  }

  /** ¿Está el audio listo (desbloqueado y no en silencio)? */
  get isReady(): boolean {
    return !this.muted && !!this.ctx && this.ctx.state === 'running';
  }

  private ready(): AudioContext | null {
    if (this.muted) return null;
    this.unlock();
    return this.ctx;
  }

  private out(): AudioNode {
    return this.master ?? this.ctx!.destination;
  }

  // Un oscilador con envolvente exponencial. Base de todas las señales.
  private tone(freq: number, start: number, dur: number, gain: number, type: Wave = 'sine') {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.out());
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  // Barrido de frecuencia (para la alarma de acelerar / calmar).
  private sweep(from: number, to: number, start: number, dur: number, gain: number, type: Wave = 'square') {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(this.out());
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  /** Un parcial de campana: sube en 3 ms y se apaga a su ritmo. */
  private ring(freq: number, start: number, decay: number, gain: number) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    osc.connect(g);
    g.connect(this.out());
    osc.start(start);
    osc.stop(start + decay + 0.05);
  }

  /** Ráfaga de ruido filtrado: el "toc" de un golpe. */
  private burst(start: number, dur: number, gain: number, type: 'highpass' | 'bandpass', freq: number, q = 1) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this.noise) {
      const len = Math.floor(ctx.sampleRate * 0.5);
      this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, start);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.out());
    src.start(start);
    src.stop(start + dur + 0.02);
  }

  /**
   * Un golpe de campana de ring. Una campana de cúpula no suena en armónicos
   * "limpios": sus parciales van a 1 · 2,32 · 4,25 · 6,63 veces la nota, y
   * los agudos se apagan antes que el grave. Dos graves casi iguales "baten"
   * y dan ese temblor metálico que se queda en el aire. Encima, el chasquido
   * del martillo.
   */
  private strike(at: number, gain = 1) {
    const f0 = 760;
    ([[1, 0.5, 3.4], [1.0035, 0.26, 3], [2.32, 0.3, 2], [4.25, 0.17, 1.2], [6.63, 0.1, 0.7], [9.4, 0.05, 0.4]] as const)
      .forEach(([r, a, d]) => this.ring(f0 * r, at, d, a * gain));
    this.burst(at, 0.03, 0.45 * gain, 'highpass', 2800);
  }

  /** Un golpe de las tablillas de madera: seco, con algo de cuerpo. */
  private clack(at: number, gain = 1, pitch = 1) {
    this.burst(at, 0.07, 0.95 * gain, 'bandpass', 1700 * pitch, 3.5);
    this.sweep(980 * pitch, 520 * pitch, at, 0.06, 0.5 * gain, 'triangle');
  }

  /** INICIO DE ASALTO: una sola campana clara ("¡box!"). */
  roundStart() {
    const ctx = this.ready();
    if (!ctx) return;
    this.strike(ctx.currentTime);
  }

  /** FIN DE ASALTO (llegada a 0): tres campanadas seguidas, como en el ring. */
  roundEnd() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    this.strike(t);
    this.strike(t + 0.3, 0.9);
    this.strike(t + 0.6, 0.85);
  }

  /** Fin de sesión: campana triple, más larga. */
  finish() {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime;
    [0, 0.3, 0.6, 0.9, 1.2].forEach((d) => this.strike(t + d, d ? 0.85 : 1));
  }

  /** INICIO DEL DESCANSO: timbre cálido y descendente, claramente distinto de
   *  la campana metálica ("cambio de fase, relaja"). Va un pelín después para
   *  no pisar el ding-ding del fin de asalto. */
  restStart() {
    const ctx = this.ready();
    if (!ctx) return;
    // Después de las tres campanadas del fin del asalto, sin pisarlas.
    const base = ctx.currentTime + 1.3;
    // Acorde suave que baja: dos notas seno graves, nada metálicas.
    this.tone(587, base, 0.5, 0.5, 'sine');        // Re5
    this.tone(440, base + 0.16, 0.6, 0.5, 'sine'); // La4
    this.tone(330, base + 0.34, 0.7, 0.45, 'sine'); // Mi4
  }

  /** AVISO DE 10 SEGUNDOS: "clac-clac-clac" de las tablillas, como en el
   *  ring. Madera y no metal: no se confunde con la campana. */
  tenSeconds() {
    const ctx = this.ready();
    if (!ctx) return;
    const base = ctx.currentTime;
    [0, 0.17, 0.34].forEach((d) => this.clack(base + d));
  }

  /** ¡ACELERA! Alarma ascendente rápida, tres blips agudos en subida. */
  accelerate() {
    const ctx = this.ready();
    if (!ctx) return;
    const base = ctx.currentTime;
    [1180, 1560, 2000].forEach((f, i) => {
      this.tone(f, base + i * 0.1, 0.12, 0.5, 'square');
    });
    // Cola de sirena corta para que sea inequívoca.
    this.sweep(1500, 2200, base + 0.32, 0.16, 0.44, 'sawtooth');
  }

  /** Vuelve al ritmo normal: dos tonos graves descendentes. */
  easeOff() {
    const ctx = this.ready();
    if (!ctx) return;
    const base = ctx.currentTime;
    this.tone(560, base, 0.16, 0.44, 'triangle');
    this.tone(360, base + 0.16, 0.24, 0.44, 'triangle');
  }

  /** PAUSA: dos tonos que caen, secos y cortos. Dice "se ha parado" sin
   *  parecerse a ninguna campana de asalto. */
  pause() {
    const ctx = this.ready();
    if (!ctx) return;
    const base = ctx.currentTime;
    this.tone(520, base, 0.1, 0.38, 'triangle');
    this.tone(330, base + 0.1, 0.18, 0.38, 'triangle');
  }

  /** REANUDAR: los mismos dos tonos al revés (suben). Espejo de `pause()`,
   *  para que parar y seguir no se confundan de oído. */
  resume() {
    const ctx = this.ready();
    if (!ctx) return;
    const base = ctx.currentTime;
    this.tone(330, base, 0.1, 0.38, 'triangle');
    this.tone(520, base + 0.1, 0.18, 0.4, 'triangle');
  }

  /** Cuenta atrás final: un toque de madera, más agudo y suave. */
  warn() {
    const ctx = this.ready();
    if (!ctx) return;
    this.clack(ctx.currentTime, 0.65, 1.4);
  }

  /**
   * Prueba explícita de sonido, para el botón "Probar sonido".
   *
   * Suena aunque la sesión esté en silencio: pulsar "probar" es pedir oírlo.
   * Devuelve `true` solo si el navegador ha dejado arrancar el audio de verdad
   * — así la pantalla puede distinguir "ha sonado, sube el volumen" de "el
   * navegador lo está bloqueando", que es justo lo que el usuario no puede
   * diagnosticar solo. `resume()` es asíncrono, por eso se espera.
   */
  async test(kind: 'start' | 'ten' | 'end' = 'start'): Promise<boolean> {
    const wasMuted = this.muted;
    this.muted = false;
    try {
      pedirCategoriaPlayback();
      this.unlock();
      const ctx = this.ctx;
      if (!ctx) return false;
      if (dormido(ctx)) {
        try { await ctx.resume(); } catch { /* el navegador puede negarse */ }
      }
      if (ctx.state !== 'running') return false;
      if (kind === 'ten') this.tenSeconds(); else if (kind === 'end') this.roundEnd(); else this.roundStart();
      return true;
    } finally {
      this.muted = wasMuted;
    }
  }
}

// ── Instancia compartida ──
// Una sola para toda la app del temporizador, para poder desbloquearla en el
// gesto de "Empezar" (page.tsx) antes de que monte el runner.
export const timerSounds = new TimerSounds();

// Engancha un desbloqueo de un solo uso a la primera interacción del usuario en
// la página del temporizador. Devuelve una función de limpieza.
export function armTimerAudio(): () => void {
  const handler = () => { timerSounds.unlock(); };
  // Volver a la app es un momento de "actividad" que el navegador acepta para
  // reanudar el audio, y es justo cuando hace falta: el contexto se suspende al
  // irte. Sin esto, salir un segundo dejaba el resto del entreno mudo.
  const alVolver = () => { if (document.visibilityState === 'visible') timerSounds.unlock(); };
  document.addEventListener('visibilitychange', alVolver);
  // Sin nombrar `AddEventListenerOptions` ni `DocumentEventMap`: son tipos de
  // la lib DOM que TypeScript resuelve pero que la regla no-undef de ESLint no
  // conoce, y daban dos errores de lint sin ningún efecto en tiempo de
  // ejecución. Se infieren igual.
  //
  // `passive` SOLO existe al añadir. Al quitar, el navegador compara el tipo, la
  // función y `capture`; pasarle `{ passive }` rompe la compilación (TS2769)
  // porque `EventListenerOptions` no tiene esa propiedad.
  const events = ['pointerdown', 'touchstart', 'mousedown', 'keydown'] as const;
  events.forEach((e) => document.addEventListener(e, handler, { passive: true }));
  return () => {
    events.forEach((e) => document.removeEventListener(e, handler));
    document.removeEventListener('visibilitychange', alVolver);
  };
}
