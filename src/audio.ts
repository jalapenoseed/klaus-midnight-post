/** Original score and Foley for the Midnight Post. All sounds are synthesized. */
namespace WinterAudio {
  type Cue = 'jump' | 'land' | 'stamp' | 'throw' | 'deliver' | 'fall' | 'finish' | 'click';

  let context: AudioContext | undefined;
  let master: GainNode;
  let music: GainNode;
  let effects: GainNode;
  let snow: AudioBuffer;
  let silent = false;
  let playing = false;
  let position = 0;
  let nextNote = 0;
  const eighth = 0.325;

  // Eight bars in D Dorian. Empty spaces leave room for travel sounds.
  const chords = [[50, 57, 64], [48, 55, 64], [53, 60, 67], [43, 55, 62],
                  [50, 57, 65], [48, 55, 62], [55, 62, 69], [45, 57, 64]];
  const melody = [[74, 0, 0, 76, 0, 81, 0, 0], [79, 0, 76, 0, 0, 0, 72, 0],
                  [77, 0, 0, 81, 0, 84, 81, 0], [79, 0, 0, 0, 74, 0, 0, 0],
                  [0, 74, 0, 77, 0, 81, 0, 86], [84, 0, 79, 0, 76, 0, 0, 0],
                  [83, 0, 81, 79, 0, 74, 0, 0], [76, 0, 0, 0, 73, 0, 0, 0]];

  function ramp(gain: GainNode, value: number, fade: number): void {
    if (!context) return;
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(value, now, fade);
  }

  export function unlock(): void {
    try {
      if (!context) {
        const Audio = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Audio) return;
        context = new Audio();
        master = context.createGain();
        music = context.createGain();
        effects = context.createGain();
        music.gain.value = 0;
        effects.gain.value = 0.75;
        master.gain.value = silent ? 0 : 0.52;
        music.connect(master);
        effects.connect(master);
        master.connect(context.destination);
        snow = context.createBuffer(1, Math.ceil(context.sampleRate * 0.36), context.sampleRate);
        const data = snow.getChannelData(0);
        let state = 765823;
        for (let i = 0; i < data.length; i++) {
          state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
          data[i] = state / 2147483648 - 1;
        }
      }
      if (context.state !== 'running') void context.resume().catch(() => {});
    } catch { /* A browser without audio can still run the route. */ }
  }

  export function mute(value: boolean): void {
    silent = value;
    if (context) ramp(master, silent ? 0 : 0.52, 0.012);
  }

  function hz(note: number): number { return 440 * Math.pow(2, (note - 69) / 12); }

  function tone(bus: GainNode, when: number, pitch: number, duration: number, volume: number,
                type: OscillatorType = 'sine', attack = 0.007, endPitch = pitch): void {
    if (!context) return;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(pitch, when);
    if (pitch !== endPitch) oscillator.frequency.exponentialRampToValueAtTime(endPitch, when + duration);
    envelope.gain.setValueAtTime(0.00001, when);
    envelope.gain.exponentialRampToValueAtTime(volume, when + attack);
    envelope.gain.exponentialRampToValueAtTime(0.00001, when + duration);
    oscillator.connect(envelope);
    envelope.connect(bus);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(when);
    oscillator.stop(when + duration + 0.01);
  }

  function brush(bus: GainNode, when: number, duration: number, centre: number, volume: number, end = centre): void {
    if (!context) return;
    const source = context.createBufferSource();
    source.buffer = snow;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(centre, when);
    filter.frequency.exponentialRampToValueAtTime(end, when + duration);
    const envelope = context.createGain();
    envelope.gain.setValueAtTime(0.00001, when);
    envelope.gain.exponentialRampToValueAtTime(volume, when + 0.012);
    envelope.gain.exponentialRampToValueAtTime(0.00001, when + duration);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(bus);
    source.onended = () => { source.disconnect(); filter.disconnect(); envelope.disconnect(); };
    source.start(when, Math.random() * 0.035, duration);
  }

  function bell(bus: GainNode, when: number, note: number, volume: number, length: number): void {
    const pitch = hz(note);
    tone(bus, when, pitch, length, volume);
    tone(bus, when, pitch * 2.01, length * 0.52, volume * 0.30);
    tone(bus, when + 0.003, pitch * 3.96, length * 0.24, volume * 0.12);
  }

  function playStep(step: number, when: number): void {
    const bar = Math.floor(step / 8) % chords.length;
    const beat = step % 8;
    const chord = chords[bar];
    if (beat === 0) {
      chord.forEach((note, i) => tone(music, when + 0.025 * i, hz(note), 2.32, 0.064 - i * 0.011, 'sine', 0.3));
    }
    const note = melody[bar][beat];
    if (note) bell(music, when, note, beat % 2 ? 0.065 : 0.09, 0.83);
    if (beat === 4 || (beat === 6 && bar % 2)) {
      tone(music, when, hz(chord[beat === 4 ? 0 : 1]), 0.25, 0.068, 'triangle');
    }
    if (bar % 2 && (beat === 2 || beat === 6)) {
      brush(music, when, 0.10, 5800, 0.024, 3800);
      tone(music, when, 2520, 0.08, 0.009);
    }
  }

  export function tick(_dt: number, active: boolean): void {
    if (!context) return;
    const shouldPlay = active && !silent && context.state === 'running';
    if (shouldPlay !== playing) {
      playing = shouldPlay;
      ramp(music, playing ? 0.57 : 0, 0.035);
      nextNote = context.currentTime + 0.03;
    }
    if (!playing) return;
    const now = context.currentTime;
    if (nextNote < now - 0.12) nextNote = now + 0.025;
    while (nextNote < now + 0.085) {
      playStep(position, nextNote);
      position = (position + 1) % 64;
      nextNote += eighth;
    }
  }

  export function play(kind: Cue): void {
    if (!context || silent || context.state !== 'running') return;
    const now = context.currentTime + 0.006;
    switch (kind) {
      case 'jump':
        brush(effects, now, 0.12, 470, 0.28, 1700);
        tone(effects, now + 0.015, 162, 0.14, 0.10, 'triangle', 0.012, 292);
        break;
      case 'land':
        tone(effects, now, 104, 0.14, 0.21, 'sine', 0.008, 47);
        brush(effects, now + 0.003, 0.14, 2600, 0.27, 650);
        break;
      case 'throw':
        brush(effects, now, 0.17, 680, 0.45, 3600);
        brush(effects, now + 0.026, 0.10, 1900, 0.15, 630);
        break;
      case 'stamp':
        tone(effects, now, 280, 0.045, 0.12, 'triangle', 0.003, 105);
        bell(effects, now + 0.018, 83, 0.18, 0.33);
        break;
      case 'deliver':
        brush(effects, now, 0.10, 540, 0.24, 210);
        [74, 81, 86].forEach((note, i) => bell(effects, now + 0.04 + 0.105 * i, note, 0.18 - i * 0.025, 0.65));
        break;
      case 'fall':
        brush(effects, now, 0.30, 2400, 0.40, 290);
        tone(effects, now + 0.025, 263, 0.35, 0.13, 'triangle', 0.018, 95);
        break;
      case 'finish':
        [74, 78, 81, 86].forEach((note, i) => bell(effects, now + 0.13 * i, note, 0.18, i === 3 ? 1.12 : 0.49));
        tone(effects, now + 0.39, hz(50), 0.97, 0.12, 'triangle', 0.04);
        break;
      case 'click':
        tone(effects, now, 680, 0.055, 0.095, 'triangle', 0.003, 520);
        break;
    }
  }
}
