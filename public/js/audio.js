'use strict';
// =============================================================
//  AUDIO: effetti sintetizzati (WebAudio), musica chiptune e
//  doppiaggio italiano locale e sintesi del dispositivo come riserva.
// =============================================================
const Snd = (() => {
  let ac = null,
    master,
    sfxBus,
    musicBus,
    noiseBuf;
  let muted = false,
    quiet = false;
  let pendingMusic = null,
    curSong = null,
    musicTimer = null,
    step = 0,
    nextTime = 0;

  const A = {};

  A.init = function () {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    ac = new C();
    master = ac.createGain();
    master.gain.value = muted ? 0 : 0.9;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12;
    comp.ratio.value = 4;
    master.connect(comp);
    comp.connect(ac.destination);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.75;
    sfxBus.connect(master);
    musicBus = ac.createGain();
    musicBus.gain.value = 0.24;
    musicBus.connect(master);
    const len = ac.sampleRate;
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (pendingMusic) {
      const p = pendingMusic;
      pendingMusic = null;
      A.music(p);
    }
  };

  A.toggleMute = () => {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.02);
    if (muted) stopLine();
    return muted;
  };
  A.isMuted = () => muted;
  A.isActive = () => ac?.state === 'running';
  A.setQuiet = (q) => {
    quiet = q;
    if (q) stopLine();
  };

  function tone(freq, dur, o = {}) {
    if (!ac) return;
    const t = o.at != null ? o.at : ac.currentTime + (o.delay || 0);
    const osc = ac.createOscillator(),
      g = ac.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + dur);
    const v = o.vol != null ? o.vol : 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(o.bus || sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur, o = {}) {
    if (!ac) return;
    const t = o.at != null ? o.at : ac.currentTime + (o.delay || 0);
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ac.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1200, t);
    f.Q.value = o.q || 0.8;
    if (o.slide) f.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const g = ac.createGain(),
      v = o.vol != null ? o.vol : 0.4;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(o.bus || sfxBus);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  const r = (a, b) => a + Math.random() * (b - a);
  const S = {
    punch() {
      tone(r(150, 190), 0.12, { type: 'sine', slide: 50, vol: 0.6 });
      noise(0.08, { freq: r(1800, 2400), vol: 0.35 });
    },
    kick() {
      tone(r(105, 130), 0.18, { type: 'sine', slide: 40, vol: 0.7 });
      noise(0.12, { freq: r(900, 1300), vol: 0.4 });
    },
    heavy() {
      tone(90, 0.35, { type: 'sine', slide: 30, vol: 0.9 });
      noise(0.25, { freq: 600, vol: 0.5, slide: 150 });
      tone(60, 0.3, { type: 'square', slide: 30, vol: 0.15 });
    },
    whoosh() {
      noise(0.13, { freq: r(450, 650), slide: 2600, q: 2, vol: 0.16 });
    },
    block() {
      tone(r(800, 900), 0.12, { type: 'triangle', vol: 0.3 });
      tone(1600, 0.08, { type: 'square', vol: 0.05 });
      noise(0.05, { freq: 4000, vol: 0.15 });
    },
    jump() {
      tone(260, 0.15, { type: 'square', slide: 520, vol: 0.07 });
    },
    land() {
      noise(0.08, { freq: 300, vol: 0.2, filter: 'lowpass' });
    },
    shield() {
      tone(1200, 0.3, { type: 'triangle', vol: 0.2, slide: 900 });
      tone(1800, 0.25, { type: 'sine', vol: 0.1 });
    },
    clang() {
      tone(1400, 0.4, { type: 'square', vol: 0.1 });
      tone(2100, 0.5, { type: 'triangle', vol: 0.14 });
      noise(0.1, { freq: 5000, vol: 0.2 });
    },
    zap() {
      noise(0.35, { freq: 3000, q: 0.5, vol: 0.3, slide: 800 });
      tone(80, 0.4, { type: 'sawtooth', vol: 0.18, slide: 40 });
    },
    thunder() {
      noise(0.9, { freq: 400, filter: 'lowpass', vol: 0.8, slide: 80 });
      noise(0.15, { freq: 5000, vol: 0.4 });
      tone(50, 0.8, { type: 'sine', vol: 0.6, slide: 25 });
    },
    laser() {
      tone(900, 0.25, { type: 'sawtooth', vol: 0.16, slide: 200 });
      tone(1800, 0.2, { type: 'square', vol: 0.05, slide: 400 });
    },
    beam() {
      tone(110, 1.3, { type: 'sawtooth', vol: 0.22, slide: 90 });
      tone(220, 1.3, { type: 'square', vol: 0.07 });
      noise(1.3, { freq: 2000, vol: 0.15, q: 0.3 });
    },
    steam() {
      noise(0.4, { freq: 5000, q: 0.4, vol: 0.14, filter: 'highpass' });
    },
    quake() {
      tone(45, 1.0, { type: 'sine', vol: 0.9, slide: 25 });
      noise(0.9, { freq: 200, filter: 'lowpass', vol: 0.8 });
    },
    cluck() {
      tone(r(500, 600), 0.07, { type: 'square', vol: 0.11, slide: 900 });
      tone(r(700, 800), 0.09, { type: 'square', vol: 0.11, slide: 400, delay: 0.09 });
    },
    electric() {
      for (let i = 0; i < 4; i++)
        tone(r(1500, 3000), 0.04, { type: 'square', vol: 0.06, delay: i * 0.03 });
      noise(0.15, { freq: 6000, vol: 0.18 });
    },
    ko() {
      tone(70, 1.2, { type: 'sine', vol: 0.9, slide: 30 });
      noise(0.8, { freq: 300, vol: 0.6, filter: 'lowpass' });
      tone(220, 0.6, { type: 'square', vol: 0.12, slide: 55 });
    },
    select() {
      tone(660, 0.06, { type: 'square', vol: 0.1 });
    },
    confirm() {
      tone(523, 0.08, { type: 'square', vol: 0.13 });
      tone(784, 0.12, { type: 'square', vol: 0.13, delay: 0.07 });
      tone(1046, 0.2, { type: 'square', vol: 0.13, delay: 0.14 });
    },
    back() {
      tone(400, 0.1, { type: 'square', vol: 0.09, slide: 200 });
    },
    ultReady() {
      [523, 659, 784, 1046].forEach((f, i) =>
        tone(f, 0.15, { type: 'square', vol: 0.09, delay: i * 0.06 }),
      );
    },
    ultStart() {
      tone(65, 1.2, { type: 'sawtooth', vol: 0.28, slide: 130 });
      [392, 523, 659, 784, 1046].forEach((f, i) =>
        tone(f, 0.5, { type: 'square', vol: 0.07, delay: 0.1 + i * 0.07 }),
      );
      noise(0.6, { freq: 800, slide: 6000, vol: 0.2 });
    },
    taunt() {
      tone(r(300, 400), 0.1, { type: 'square', vol: 0.07, slide: 600 });
      tone(r(500, 600), 0.1, { type: 'square', vol: 0.07, slide: 300, delay: 0.1 });
    },
    bell() {
      [880, 1320].forEach((f, i) => tone(f, 1.2, { type: 'sine', vol: 0.22, delay: i * 0.02 }));
    },
    tick() {
      tone(1000, 0.03, { type: 'square', vol: 0.04 });
    },
    vs() {
      tone(110, 0.8, { type: 'sawtooth', vol: 0.25, slide: 55 });
      noise(0.5, { freq: 300, filter: 'lowpass', vol: 0.5 });
    },
    flap() {
      noise(0.12, { freq: 900, q: 1.5, vol: 0.08 });
    },
  };

  A.sfx = (name) => {
    if (!ac || muted || quiet) return;
    const f = S[name];
    if (f) f();
  };

  // ---------------- Musica ----------------
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const _ = null;
  const SONGS = {
    menu: {
      bpm: 112,
      arp: 2,
      lead: 'square',
      chords: [
        [60, 'M'],
        [57, 'm'],
        [53, 'M'],
        [55, 'M'],
      ],
      mel: [
        72,
        _,
        _,
        76,
        _,
        _,
        79,
        _,
        77,
        _,
        76,
        _,
        74,
        _,
        72,
        _,
        69,
        _,
        _,
        72,
        _,
        _,
        76,
        _,
        74,
        _,
        72,
        _,
        71,
        _,
        69,
        _,
        65,
        _,
        _,
        69,
        _,
        _,
        72,
        _,
        77,
        _,
        76,
        _,
        74,
        _,
        72,
        _,
        71,
        _,
        _,
        74,
        _,
        _,
        79,
        _,
        77,
        _,
        74,
        _,
        71,
        _,
        67,
        _,
      ],
      drums: 'k---s---k-k-s---',
    },
    fight: {
      bpm: 150,
      arp: 1,
      lead: 'square',
      chords: [
        [57, 'm'],
        [53, 'M'],
        [55, 'M'],
        [52, 'M'],
      ],
      mel: [
        69,
        _,
        72,
        _,
        76,
        _,
        74,
        72,
        _,
        69,
        _,
        72,
        74,
        _,
        72,
        _,
        72,
        _,
        69,
        _,
        65,
        _,
        69,
        72,
        _,
        77,
        _,
        76,
        74,
        _,
        72,
        _,
        71,
        _,
        74,
        _,
        79,
        _,
        77,
        74,
        _,
        71,
        _,
        74,
        76,
        _,
        77,
        _,
        76,
        _,
        80,
        _,
        83,
        _,
        80,
        76,
        _,
        74,
        _,
        72,
        71,
        _,
        68,
        _,
      ],
      drums: 'k-h-s-hkk-h-s-hh',
    },
    results: {
      bpm: 126,
      arp: 2,
      lead: 'triangle',
      chords: [
        [60, 'M'],
        [65, 'M'],
        [67, 'M'],
        [60, 'M'],
      ],
      mel: [
        72,
        _,
        76,
        _,
        79,
        _,
        84,
        _,
        79,
        _,
        76,
        _,
        79,
        _,
        _,
        _,
        77,
        _,
        81,
        _,
        84,
        _,
        81,
        _,
        77,
        _,
        81,
        _,
        84,
        _,
        _,
        _,
        79,
        _,
        83,
        _,
        86,
        _,
        83,
        _,
        79,
        _,
        83,
        _,
        86,
        _,
        84,
        _,
        84,
        _,
        _,
        _,
        79,
        _,
        _,
        _,
        76,
        _,
        _,
        _,
        72,
        _,
        _,
        _,
      ],
      drums: 'k---s---k---s-h-',
    },
  };
  const BASS = [0, _, 0, 12, _, 0, 12, _, 0, _, 0, 12, _, 0, 7, 12];

  function kickDrum(t) {
    tone(150, 0.16, { type: 'sine', slide: 40, vol: 0.6, at: t, bus: musicBus });
  }
  function snare(t) {
    noise(0.12, { freq: 1800, vol: 0.32, at: t, bus: musicBus });
    tone(190, 0.08, { type: 'triangle', vol: 0.18, at: t, bus: musicBus });
  }
  function hat(t) {
    noise(0.03, { freq: 8000, filter: 'highpass', vol: 0.1, at: t, bus: musicBus });
  }

  function schedStep(song, i, t) {
    const sd = 60 / song.bpm / 4;
    const bar = Math.floor(i / 16) % 4,
      s = i % 16;
    const [root, q] = song.chords[bar];
    const b = BASS[s];
    if (b !== null)
      tone(midi(root - 24 + b), sd * 0.9, { type: 'triangle', vol: 0.55, at: t, bus: musicBus });
    const mi = bar * 16 + s,
      m = song.mel[mi];
    if (m) {
      let len = 1;
      while (len < 4 && song.mel[(mi + len) % 64] === null) len++;
      tone(midi(m), sd * len * 0.92, { type: song.lead, vol: 0.11, at: t, bus: musicBus });
    }
    if (song.arp && s % song.arp === 0) {
      const tones = q === 'm' ? [0, 3, 7, 12] : [0, 4, 7, 12];
      const n = tones[(s / song.arp) % 4];
      tone(midi(root + n), sd * 0.8, { type: 'triangle', vol: 0.06, at: t, bus: musicBus });
    }
    const d = song.drums[s];
    if (d === 'k') kickDrum(t);
    if (d === 's') snare(t);
    if (d === 'h') hat(t);
  }

  A.music = (name) => {
    if (!ac) {
      pendingMusic = name;
      return;
    }
    if (curSong === name) return;
    A.stopMusic();
    const song = SONGS[name];
    if (!song) return;
    curSong = name;
    step = 0;
    nextTime = ac.currentTime + 0.08;
    musicTimer = setInterval(() => {
      if (nextTime < ac.currentTime - 0.25) nextTime = ac.currentTime + 0.05;
      const sd = 60 / song.bpm / 4;
      while (nextTime < ac.currentTime + 0.15) {
        schedStep(song, step, nextTime);
        nextTime += sd;
        step++;
      }
    }, 30);
  };
  A.stopMusic = () => {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
    curSong = null;
  };

  // Un solo parlante. Il numero di richiesta invalida le decodifiche in ritardo.
  const decoded = new Map();
  let current = null,
    serial = 0,
    lastKey = '',
    lastAt = -Infinity;
  function duck(on) {
    if (!ac) return;
    musicBus.gain.setTargetAtTime(on ? 0.085 : 0.24, ac.currentTime, on ? 0.025 : 0.13);
    sfxBus.gain.setTargetAtTime(on ? 0.51 : 0.75, ac.currentTime, on ? 0.018 : 0.08);
  }
  function stopLine() {
    serial++;
    lastKey = '';
    if (current) {
      const { gain, source } = current;
      current = null;
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.008);
      source.stop(ac.currentTime + 0.04);
    }
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel();
    duck(false);
  }
  A.stopLine = stopLine;
  function fallback(text, female, request) {
    const engine = window.speechSynthesis;
    if (!engine) return;
    const italian = engine.getVoices().filter((v) => v.localService && /^it([-_]|$)/i.test(v.lang));
    const names = female
      ? /elsa|alice|federica|isabella|giulia|silvia|paola|sara|lucia|female/i
      : /cosimo|giorgio|luca|diego|lorenzo|paolo|marco|\bmale\b/i;
    const voice =
      italian.find((v) => names.test(v.name)) ||
      italian.find((v) => !/cosimo|giorgio|diego|elsa|alice|federica|isabella/i.test(v.name)) ||
      italian[0];
    if (!voice) return;
    const line = new SpeechSynthesisUtterance(text);
    line.lang = 'it-IT';
    line.voice = voice;
    line.rate = 1;
    line.pitch = names.test(voice.name) ? 1 : female ? 1.06 : 0.96;
    line.onend = line.onerror = () => {
      if (request === serial) duck(false);
    };
    duck(true);
    engine.speak(line);
  }
  function decode(key, encoded) {
    if (!decoded.has(key)) {
      const bytes = Uint8Array.from(atob(encoded), (ch) => ch.charCodeAt(0));
      decoded.set(key, ac.decodeAudioData(bytes.buffer));
    }
    return decoded.get(key);
  }
  A.say = async (text, { actor } = {}) => {
    if (!text || muted || quiet || !ac || ac.state === 'closed') return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const id = actor?.id || 'ref';
    const key = id + '|' + text;
    // Un esito in rete può essere notificato dalla simulazione e dal server.
    if (lastKey === key && ac.currentTime - lastAt < 0.6) return;
    stopLine();
    lastKey = key;
    lastAt = ac.currentTime;
    const request = serial;
    const profile = typeof DOPPIAGGIO !== 'undefined' ? DOPPIAGGIO[id] : undefined;
    const encoded = profile?.lines[text];
    let buffer;
    if (encoded) {
      try {
        buffer = await decode(key, encoded);
      } catch {
        decoded.delete(key);
      }
    }
    if (request !== serial || muted || quiet) return;
    if (!buffer) {
      const female = profile
        ? profile.sex === 'f'
        : ['lescio', 'mutinelli', 'papa', 'baldo'].includes(id);
      try {
        fallback(text, female, request);
      } catch {
        duck(false);
      }
      return;
    }
    const source = ac.createBufferSource(),
      gain = ac.createGain();
    source.buffer = buffer;
    gain.gain.value = 1.13;
    source.connect(gain);
    gain.connect(master);
    current = { source, gain };
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (request !== serial) return;
      current = null;
      duck(false);
    };
    duck(true);
    source.start();
  };

  return A;
})();
