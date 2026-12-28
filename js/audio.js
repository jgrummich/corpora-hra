'use strict';
// =====================================================================
//  AUDIO – všechny zvuky se generují za běhu přes Web Audio API.
//  Žádné zvukové soubory: šum, oscilátory, filtry a obálky.
//
//  Místnost si v data.js řekne o ambienci: rooms.xxx.ambience = ['vent', ...]
//  Dostupné vrstvy: viz LAYERS níže.  Efekty: Sound.sfx('door' | 'ding' | ...)
// =====================================================================
const Sound = (() => {
  let ctx = null, master = null, noise = {};
  let enabled = true, volume = 0.7, duck = 1;
  let roomId = null, layers = [];      // aktuální ambience místnosti
  let liftLayer = null;                // hudba ve výtahu (ovládací panel)
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------------------------------------------------------------
  //  Inicializace (prohlížeč povolí zvuk až po kliknutí / klávese)
  // ---------------------------------------------------------------
  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = enabled ? volume : 0;
      master.connect(ctx.destination);
      noise = { white: makeNoise('white'), pink: makeNoise('pink'), brown: makeNoise('brown') };
      if (roomId) { const id = roomId; roomId = null; setRoom(id); }
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function makeNoise(type) {
    const len = ctx.sampleRate * 3, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0, b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (type === 'brown') { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (type === 'pink') {
        b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
      } else d[i] = w;
    }
    return buf;
  }

  // ---------------------------------------------------------------
  //  Stavební kostky
  // ---------------------------------------------------------------
  const gain = (v, dest) => { const g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; };
  const filt = (type, f, q, dest) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q != null) n.Q.value = q; if (dest) n.connect(dest); return n; };
  const osc = (type, f, dest) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; if (dest) o.connect(dest); o.start(); return o; };
  const noiseSrc = (kind, dest) => { const s = ctx.createBufferSource(); s.buffer = noise[kind]; s.loop = true; if (dest) s.connect(dest); s.start(0, rnd(0, 2.5)); return s; };
  /** Pomalé kolísání parametru (LFO). */
  const lfo = (param, rate, depth) => { const o = osc('sine', rate); const g = gain(depth); o.connect(g); g.connect(param); return o; };

  /** Krátký tón s obálkou (pro efekty a hudbu). */
  function tone(dest, { f = 440, type = 'sine', t = ctx.currentTime, a = 0.005, d = 0.3, v = 0.2, f2 = null, slide = 0.05 }) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + slide);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    o.connect(g); g.connect(dest);
    o.start(t); o.stop(t + a + d + 0.05);
  }
  /** Krátký šumový ťuk (kliknutí, kroky, klávesy, kapky). */
  function burst(dest, { t = ctx.currentTime, d = 0.04, v = 0.2, type = 'bandpass', f = 2000, q = 1, kind = 'white' }) {
    const s = ctx.createBufferSource(), fl = filt(type, f, q), g = ctx.createGain();
    s.buffer = noise[kind];
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(fl); fl.connect(g); g.connect(dest);
    s.start(t, rnd(0, 2)); s.stop(t + d + 0.02);
  }
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  /** Vrstva ambience: out = výstupní gain, nodes = vše, co se má zastavit, tick = průběžná logika. */
  function layer(build) {
    const out = gain(0);
    const L = { out, nodes: [], tick: null, timers: {} };
    build(L, out);
    return L;
  }
  /** Náhodně se opakující událost uvnitř vrstvy. */
  function every(L, key, min, max, dt, fn) {
    L.timers[key] = (L.timers[key] ?? rnd(0, max)) - dt;
    if (L.timers[key] <= 0) { L.timers[key] = rnd(min, max); fn(); }
  }

  // ---------------------------------------------------------------
  //  AMBIENCE
  // ---------------------------------------------------------------
  const LAYERS = {
    // vzduchotechnika – tiché hučení v kancelářích
    hvac: (L, out) => {
      const f = filt('lowpass', 280, 0.5, out);
      L.nodes.push(noiseSrc('brown', gain(0.32, f)));
      L.vol = 0.3;
    },
    // zářivky – brum 100 Hz a občasné prasknutí startéru
    fluoro: (L, out) => {
      const b = filt('bandpass', 200, 3, gain(0.05, out));
      L.nodes.push(osc('sawtooth', 100, b));
      L.tick = (dt) => every(L, 'crackle', 2.5, 9, dt, () => {
        for (let i = 0; i < 3; i++) burst(out, { t: ctx.currentTime + i * rnd(0.03, 0.09), d: 0.03, v: 0.25, f: 3500, q: 0.8 });
      });
      L.vol = 0.45;
    },
    // ventilace v suterénu – hlučná, s kolísáním a lopatkami větráku
    vent: (L, out) => {
      const body = gain(0.6, out), mod = gain(1, body);
      const f = filt('bandpass', 420, 0.6, mod);
      L.nodes.push(noiseSrc('pink', f));
      const rumble = filt('lowpass', 140, 0.7, body);
      L.nodes.push(noiseSrc('brown', gain(0.7, rumble)));
      L.nodes.push(osc('sine', 118, gain(0.05, out)));               // motor
      L.nodes.push(lfo(mod.gain, 17, 0.12));                          // lopatky
      L.nodes.push(lfo(f.frequency, 0.13, 90));                       // kolísání proudu
      L.tick = (dt) => every(L, 'rattle', 4, 11, dt, () => {         // plechové zachrastění
        for (let i = 0; i < 5; i++) burst(out, { t: ctx.currentTime + i * 0.045, d: 0.035, v: 0.12, f: 1300, q: 4 });
      });
      L.vol = 0.75;
    },
    // robotický vysavač – motor + kartáče, pan a hlasitost podle polohy vysavače
    robovac: (L, out) => {
      const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
      pan.connect(out);
      const motorF = filt('lowpass', 900, 1, gain(0.18, pan));
      const motor = osc('sawtooth', 160, motorF);
      const brush = filt('bandpass', 2600, 1.4, gain(0.5, pan));
      L.nodes.push(motor, noiseSrc('white', brush));
      L.nodes.push(lfo(brush.frequency, 6, 400));
      let lastDir = 0;
      L.tick = (dt, env) => {
        const o = env.room && env.room.objects.find((q) => q.type === 'robovac');
        if (!o) return;
        const x = o.vx ?? o.x, k = Math.cos(env.time * 0.45);
        if (pan.pan) pan.pan.setTargetAtTime(clamp((x - env.camX - 640) / 640, -1, 1), ctx.currentTime, 0.1);
        const dist = Math.abs(x - env.px);
        L.out.gain.setTargetAtTime(L.vol * clamp(1.15 - dist / 900, 0.2, 1), ctx.currentTime, 0.2);
        motor.frequency.setTargetAtTime(150 + 35 * Math.abs(k), ctx.currentTime, 0.1);   // při otáčení zpomalí
        const dir = Math.sign(k);
        if (dir !== lastDir && lastDir !== 0) {                                         // náraz do zdi a otočka
          tone(pan, { f: 120, type: 'triangle', d: 0.12, v: 0.25 });
          tone(pan, { f: 1760, d: 0.08, v: 0.05, t: ctx.currentTime + 0.15 });
        }
        lastDir = dir;
      };
      L.vol = 0.55; L.managed = true;
    },
    // marketing – psi občas štěknou (jednou nebo dvakrát po sobě)
    barks: (L, out) => {
      L.tick = (dt) => every(L, 'bark', 3, 11, dt, () => {
        const n = Math.random() < 0.4 ? 2 : 1, base = rnd(380, 640);
        for (let i = 0; i < n; i++) {
          const t0 = ctx.currentTime + i * rnd(0.16, 0.24);
          tone(out, { f: base * 1.25, f2: base * 0.8, slide: 0.08, type: 'sawtooth', t: t0, a: 0.004, d: 0.1, v: 0.06 });
          burst(out, { t: t0, d: 0.08, v: 0.2, f: base * 2, q: 1.5 });
        }
      });
      L.vol = 0.5;
    },
    // sklad – servomotory robotických krav, cupitání kovových nohou a občas rána
    robots: (L, out) => {
      L.nodes.push(osc('sawtooth', 92, filt('lowpass', 380, 0.8, gain(0.05, out))));
      L.tick = (dt) => {
        every(L, 'servo', 0.6, 2.2, dt, () => tone(out, { f: rnd(500, 700), f2: rnd(800, 1100), slide: 0.2, type: 'triangle', d: 0.22, v: 0.035 }));
        every(L, 'step', 0.22, 0.55, dt, () => burst(out, { d: 0.03, v: 0.1, f: 1400, q: 2 }));
        every(L, 'clank', 9, 22, dt, () => {
          burst(out, { d: 0.25, v: 0.45, type: 'lowpass', f: 400, kind: 'brown' });
          tone(out, { f: 140, f2: 70, slide: 0.2, type: 'triangle', d: 0.35, v: 0.18 });
        });
      };
      L.vol = 0.55;
    },
    // střecha – holubi vrkají a občas zatřepou křídly
    pigeons: (L, out) => {
      L.tick = (dt) => {
        every(L, 'coo', 3, 8, dt, () => {
          const t0 = ctx.currentTime, f = rnd(300, 380);
          tone(out, { f, f2: f * 0.8, slide: 0.18, type: 'sine', t: t0, a: 0.03, d: 0.22, v: 0.08 });
          tone(out, { f: f * 1.05, f2: f * 0.75, slide: 0.3, type: 'sine', t: t0 + 0.3, a: 0.04, d: 0.4, v: 0.07 });
        });
        every(L, 'flap', 7, 18, dt, () => { for (let i = 0; i < 4; i++) burst(out, { t: ctx.currentTime + i * 0.07, d: 0.05, v: 0.12, f: 900, q: 0.8 }); });
      };
      L.vol = 0.6;
    },
    // board – tlumené basy z repráků, hi-hat a cinkání skleniček
    club: (L, out) => {
      L.tick = (dt) => {
        every(L, 'kick', 0.55, 0.6, dt, () => tone(out, { f: 110, f2: 45, slide: 0.12, type: 'sine', d: 0.18, v: 0.2 }));
        every(L, 'hat', 0.27, 0.3, dt, () => burst(out, { d: 0.03, v: 0.04, f: 7000, q: 1 }));
        every(L, 'clink', 6, 14, dt, () => tone(out, { f: rnd(2200, 2800), type: 'sine', d: 0.25, v: 0.05 }));
      };
      L.vol = 0.45;
    },
    // servery – vzduch z ventilátorů, pískání, cvakání disků
    servers: (L, out) => {
      L.nodes.push(noiseSrc('pink', filt('highpass', 1200, 0.7, gain(0.14, out))));
      L.nodes.push(noiseSrc('brown', filt('lowpass', 220, 0.7, gain(0.5, out))));
      L.nodes.push(osc('sine', 3150, gain(0.006, out)));
      L.tick = (dt) => every(L, 'hdd', 0.4, 2.5, dt, () => {
        const n = Math.floor(rnd(1, 5));
        for (let i = 0; i < n; i++) burst(out, { t: ctx.currentTime + i * rnd(0.02, 0.07), d: 0.012, v: 0.16, f: 4200, q: 3 });
      });
      L.vol = 0.6;
    },
    // open space – klimatizace + někdo pořád píše na klávesnici
    keyboards: (L) => {
      L.tick = (dt) => every(L, 'typing', 1.5, 6, dt, () => {
        const n = Math.floor(rnd(6, 22)), pan = rnd(-0.8, 0.8);
        const p = ctx.createStereoPanner ? ctx.createStereoPanner() : gain(1);
        if (p.pan) p.pan.value = pan;
        p.connect(L.out);
        let t = ctx.currentTime;
        for (let i = 0; i < n; i++) { t += rnd(0.06, 0.2); burst(p, { t, d: 0.018, v: rnd(0.08, 0.16), f: rnd(2500, 4000), q: 2 }); }
      });
      L.vol = 0.5;
    },
    // automat a lednice – nízký brum
    vending: (L, out) => {
      L.nodes.push(osc('sine', 50, gain(0.08, out)), osc('sine', 100, gain(0.03, out)));
      L.nodes.push(noiseSrc('pink', filt('bandpass', 320, 2, gain(0.05, out))));
      L.vol = 0.4;
    },
    fridge: (L, out) => {
      L.nodes.push(osc('sine', 60, gain(0.08, out)), osc('triangle', 120, gain(0.02, out)));
      L.nodes.push(noiseSrc('brown', filt('lowpass', 160, 0.5, gain(0.2, out))));
      L.tick = (dt) => every(L, 'drip', 6, 15, dt, () => tone(out, { f: 1400, f2: 500, slide: 0.06, d: 0.09, v: 0.08 })); // kohoutek
      L.vol = 0.45;
    },
    // venku – vítr, vzdálený provoz, ptáci
    outdoor: (L, out) => {
      const wind = filt('lowpass', 500, 0.8, gain(0.5, out));
      L.nodes.push(noiseSrc('brown', wind), lfo(wind.frequency, 0.07, 260));
      L.nodes.push(noiseSrc('brown', filt('lowpass', 110, 0.7, gain(0.45, out))));
      L.tick = (dt) => every(L, 'bird', 3, 10, dt, () => {
        let t = ctx.currentTime;
        const base = rnd(2600, 3600), n = Math.floor(rnd(2, 5));
        for (let i = 0; i < n; i++) { tone(out, { t, f: base, f2: base * rnd(1.2, 1.5), slide: 0.07, d: 0.08, v: 0.03 }); t += rnd(0.1, 0.18); }
      });
      L.vol = 0.6;
    },
    // vyústění šachty v uličce – hlasitější fukar
    ventout: (L, out) => {
      const f = filt('bandpass', 650, 0.5, gain(0.6, out));
      L.nodes.push(noiseSrc('pink', f), lfo(f.frequency, 0.2, 150));
      L.tick = (dt) => every(L, 'flap', 3, 8, dt, () => {
        for (let i = 0; i < 4; i++) burst(out, { t: ctx.currentTime + i * 0.06, d: 0.04, v: 0.1, f: 900, q: 3 });
      });
      L.vol = 0.55;
    },
    // kapající trubky (úklidová komora)
    drip: (L, out) => {
      const echo = ctx.createDelay(); echo.delayTime.value = 0.13;
      const fb = gain(0.3); echo.connect(fb); fb.connect(echo); echo.connect(gain(0.5, out));
      L.tick = (dt) => every(L, 'drip', 1.2, 4, dt, () => {
        const f = rnd(1200, 2000);
        tone(out, { f, f2: f * 0.35, slide: 0.05, d: 0.08, v: 0.18 });
        tone(echo, { f, f2: f * 0.35, slide: 0.05, d: 0.08, v: 0.1 });
      });
      L.vol = 0.55;
    },
    // ředitelův minigolf – ťuk holí, kutálení, občas cinknutí v jamce
    putt: (L, out) => {
      let lastCycle = null;
      L.tick = (dt, env) => {
        const cyc = Math.floor(env.time * 0.22);
        if (lastCycle !== null && cyc !== lastCycle) {
          const t = ctx.currentTime;
          if (lastCycle % 3 === 2) {                                   // míček zapadl
            tone(out, { t, f: 330, type: 'triangle', d: 0.08, v: 0.25 });
            tone(out, { t: t + 0.07, f: 260, type: 'triangle', d: 0.1, v: 0.2 });
          }
          tone(out, { t: t + 0.5, f: 950, type: 'triangle', d: 0.035, v: 0.3 }); // ťuk holí
          burst(out, { t: t + 0.5, d: 0.03, v: 0.2, f: 2500, q: 2 });
          // kutálení po umělé trávě
          const s = ctx.createBufferSource(), fl = filt('bandpass', 700, 1.5), g = ctx.createGain();
          s.buffer = noise.white; g.gain.setValueAtTime(0.05, t + 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
          s.connect(fl); fl.connect(g); g.connect(out); s.start(t + 0.55, rnd(0, 1)); s.stop(t + 4.3);
        }
        lastCycle = cyc;
      };
      L.vol = 0.7;
    },
    // LOBBY HUDBA – bossa nova z „reproduktorů ve stropě“
    lobby: (L, out) => {
      const speaker = filt('lowpass', 3200, 0.7, filt('highpass', 160, 0.7, out)); // podhledový reproduktor
      const verb = ctx.createDelay(); verb.delayTime.value = 0.21;
      const vfb = gain(0.28); verb.connect(vfb); vfb.connect(verb); verb.connect(gain(0.35, speaker));
      const bus = gain(1, speaker); bus.connect(verb);
      // Cmaj7 – Am7 – Dm7 – G7 – Em7 – A7 – Dm7 – G7(b9)
      const prog = [[48, [64, 67, 71, 74]], [45, [64, 67, 72, 76]], [50, [65, 69, 72, 76]], [43, [65, 71, 74, 77]],
        [52, [62, 67, 71, 74]], [45, [61, 67, 71, 76]], [50, [65, 69, 72, 77]], [43, [65, 68, 71, 74]]];
      const scale = [72, 74, 76, 79, 81, 84, 86];
      const beat = 60 / 84;
      let next = ctx.currentTime + 0.1, step = 0, lastMel = 76;
      const epiano = (n, t, v) => { tone(bus, { t, f: midi(n), d: 1.4, v }); tone(bus, { t, f: midi(n) * 2.005, d: 0.5, v: v * 0.25 }); };
      L.tick = () => {
        while (next < ctx.currentTime + 0.25) {
          const bar = Math.floor(step / 8) % prog.length, e = step % 8, [root, chord] = prog[bar];
          // bossa rytmus akordů (osminy 0, 3, 6)
          if (e === 0 || e === 3 || e === 6) chord.forEach((n, i) => epiano(n, next + i * 0.012, 0.075));
          // basa: 1 a 3 doba + přírazy
          if (e === 0) tone(bus, { t: next, f: midi(root - 12), type: 'triangle', d: 0.9, v: 0.3 });
          if (e === 4) tone(bus, { t: next, f: midi(root - 5), type: 'triangle', d: 0.7, v: 0.22 });
          if (e === 7) tone(bus, { t: next, f: midi(root - 13), type: 'triangle', d: 0.3, v: 0.07 });
          // metličky
          burst(bus, { t: next, d: e % 2 ? 0.05 : 0.09, v: e % 2 ? 0.02 : 0.035, type: 'highpass', f: 6500, q: 0.5 });
          // vibrafon – líná melodie z pentatoniky
          if ((e === 0 || e === 2 || e === 5) && Math.random() < 0.55) {
            const i = clamp(scale.indexOf(lastMel) + Math.floor(rnd(-2, 3)), 0, scale.length - 1);
            lastMel = scale[i];
            tone(bus, { t: next, f: midi(lastMel), d: 1.6, v: 0.11 });
            tone(bus, { t: next, f: midi(lastMel) * 4, d: 0.25, v: 0.016 });
          }
          next += beat / 2; step++;
        }
      };
      L.vol = 0.9;
    },
  };

  function makeLayer(name) {
    const def = LAYERS[name];
    if (!def) { console.warn('Neznámá zvuková vrstva', name); return null; }
    const L = layer(def);
    L.name = name;
    L.out.connect(master);
    L.out.gain.setTargetAtTime(L.vol ?? 0.5, ctx.currentTime, 0.6);
    return L;
  }
  function killLayer(L, fade = 0.5) {
    L.out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
    L.tick = null;
    setTimeout(() => { L.nodes.forEach((n) => { try { n.stop(); } catch (e) { /* už stojí */ } }); L.out.disconnect(); }, fade * 1000 + 300);
  }

  /** Přepne ambienci podle místnosti (plynulé prolnutí). */
  function setRoom(id) {
    if (id === roomId) return;
    roomId = id;
    if (!ctx) return;
    layers.forEach((L) => killLayer(L));
    const room = GAME_DATA.rooms[id];
    layers = ((room && room.ambience) || []).map(makeLayer).filter(Boolean);
  }

  /** Volá se každý snímek z herní smyčky. env: { room, camX, px, time, mode } */
  function update(dt, env) {
    if (!ctx) return;
    const want = !enabled ? 0 : env.mode === 'menu' || env.mode === 'dayend' ? 0.25 : env.mode === 'paused' ? 0.4 : 1;
    if (Math.abs(want - duck) > 0.001) { duck = want; master.gain.setTargetAtTime(volume * duck, ctx.currentTime, 0.3); }
    for (const L of layers) if (L.tick) L.tick(dt, env);
    if (liftLayer && liftLayer.tick) liftLayer.tick(dt, env);
  }

  // ---------------------------------------------------------------
  //  EFEKTY
  // ---------------------------------------------------------------
  const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
  function dtmf(k, t = ctx.currentTime) {
    const f = DTMF[k]; if (!f) return;
    f.forEach((x) => tone(master, { t, f: x, a: 0.004, d: 0.11, v: 0.06 }));
  }
  const SFX = {
    door() {
      const t = ctx.currentTime;
      tone(master, { t, f: 2200, f2: 1700, slide: 0.08, type: 'triangle', d: 0.08, v: 0.03 });       // klika
      burst(master, { t: t + 0.05, d: 0.25, v: 0.25, type: 'lowpass', f: 700, q: 0.7, kind: 'brown' }); // otevření
      tone(master, { t: t + 0.35, f: 85, d: 0.18, v: 0.3 });                                            // zavření
      burst(master, { t: t + 0.35, d: 0.06, v: 0.2, type: 'lowpass', f: 1200 });
    },
    gate() {                       // kovová branka v pletivu: západka a zarachocení
      const t = ctx.currentTime;
      tone(master, { t, f: 1900, f2: 1500, slide: 0.05, type: 'square', d: 0.05, v: 0.03 });
      for (let i = 0; i < 7; i++) burst(master, { t: t + 0.08 + i * rnd(0.03, 0.06), d: 0.05, v: 0.12, f: rnd(2200, 3400), q: 8 });
      tone(master, { t: t + 0.42, f: 520, type: 'triangle', d: 0.35, v: 0.1 });
      tone(master, { t: t + 0.42, f: 1370, d: 0.25, v: 0.03 });
    },
    ding() {
      const t = ctx.currentTime;
      [[1318.5, 0], [1046.5, 0.32]].forEach(([f, dt]) => {
        tone(master, { t: t + dt, f, d: 1.4, v: 0.12 });
        tone(master, { t: t + dt, f: f * 2.76, d: 0.4, v: 0.02 });
      });
    },
    liftButton() { tone(master, { f: 1800, type: 'square', d: 0.03, v: 0.03 }); },
    pickup() { burst(master, { d: 0.05, v: 0.3, type: 'lowpass', f: 1500 }); },
    hangup() {
      const t = ctx.currentTime;
      burst(master, { t, d: 0.06, v: 0.35, type: 'lowpass', f: 1200 });
      for (let i = 0; i < 3; i++) tone(master, { t: t + 0.2 + i * 0.36, f: 425, d: 0.17, a: 0.01, v: 0.05 }); // obsazovací tón
    },
    dial() {                       // oznamovací tón, vytočení, vyzvánění
      const t = ctx.currentTime;
      tone(master, { t, f: 425, a: 0.01, d: 0.6, v: 0.05 });
      '4711'.split('').forEach((k, i) => dtmf(k, t + 0.7 + i * 0.16));
      for (let i = 0; i < 2; i++) tone(master, { t: t + 1.6 + i * 1.3, f: 425, a: 0.02, d: 0.75, v: 0.045 });
    },
    ring() {                       // zvonění pevné linky
      const t = ctx.currentTime;
      for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) tone(master, { t: t + r * 0.9 + i * 0.05, f: i % 2 ? 1150 : 1450, type: 'square', a: 0.003, d: 0.04, v: 0.035 });
    },
    hold() {                       // znělka čekací smyčky
      const t = ctx.currentTime;
      [72, 76, 79, 84, 79].forEach((n, i) => tone(master, { t: t + i * 0.22, f: midi(n), d: 0.5, v: 0.05 }));
    },
    item() {
      const t = ctx.currentTime;
      tone(master, { t, f: midi(79), d: 0.25, v: 0.06 });
      tone(master, { t: t + 0.09, f: midi(84), d: 0.4, v: 0.06 });
    },
    alarm() {                      // požární hlásič (z dálky, ze sklepa)
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = filt('lowpass', 1400, 1);
      o.type = 'square';
      for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(650, t + i * 0.5); o.frequency.linearRampToValueAtTime(1150, t + i * 0.5 + 0.45); }
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.1); g.gain.setValueAtTime(0.05, t + 2.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.1);
      o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 3.2);
    },
    rage() {                       // rage mód: zkreslený řev
      const t = ctx.currentTime;
      tone(master, { t, f: 120, f2: 70, slide: 0.9, type: 'sawtooth', d: 1.1, v: 0.12 });
      tone(master, { t, f: 175, f2: 98, slide: 0.9, type: 'square', d: 1.0, v: 0.05 });
      burst(master, { t, d: 1.0, v: 0.3, type: 'lowpass', f: 650, q: 1, kind: 'brown' });
    },
    smash() {                      // rána, třísky a střepy
      const t = ctx.currentTime;
      burst(master, { t, d: 0.35, v: 0.45, type: 'lowpass', f: 900, kind: 'brown' });
      tone(master, { t, f: 70, d: 0.25, v: 0.3 });
      for (let i = 0; i < 6; i++) burst(master, { t: t + 0.05 + i * rnd(0.02, 0.07), d: 0.08, v: 0.12, f: rnd(2500, 5000), q: 6 });
    },
    heart() {                      // infarkt: zpomalující tlukot srdce
      const t = ctx.currentTime;
      for (let i = 0; i < 4; i++) {
        tone(master, { t: t + i * (0.5 + i * 0.12), f: 58, d: 0.13, v: 0.35 });
        tone(master, { t: t + i * (0.5 + i * 0.12) + 0.17, f: 48, d: 0.13, v: 0.25 });
      }
    },
    nuke() {                       // atomový výbuch: prásknutí, dlouhé dunění, valení
      const t = ctx.currentTime;
      burst(master, { t, d: 0.3, v: 0.9, type: 'lowpass', f: 4000, kind: 'white' });
      burst(master, { t, d: 5.5, v: 0.9, type: 'lowpass', f: 380, q: 0.7, kind: 'brown' });
      tone(master, { t, f: 62, f2: 26, slide: 3.5, d: 5, v: 0.55 });
      tone(master, { t, f: 95, f2: 34, slide: 3, type: 'sawtooth', d: 3.5, v: 0.07 });
      for (let i = 0; i < 12; i++) burst(master, { t: t + 0.4 + i * rnd(0.18, 0.4), d: 0.9, v: 0.22, type: 'lowpass', f: rnd(250, 800), kind: 'brown' });
    },
    scanOk() { tone(master, { f: 880, d: 0.1, v: 0.06 }); tone(master, { f: 1320, d: 0.25, v: 0.06, t: ctx.currentTime + 0.1 }); },
    scanFail() { tone(master, { f: 220, type: 'square', d: 0.25, v: 0.04 }); },
  };

  return {
    unlock,
    setRoom,
    update,
    /** Spustí efekt podle jména (bez chyby, pokud zvuk ještě není povolený). */
    sfx(name) { if (!ctx || !enabled || !SFX[name]) return; try { SFX[name](); } catch (e) { console.warn(e); } },
    /** Tón klávesy telefonu (DTMF). */
    key(k) { if (ctx && enabled) dtmf(k); },
    /** Hudba ve výtahu, dokud je otevřený ovládací panel. */
    lift(on) {
      if (!ctx) return;
      if (on && !liftLayer && !layers.some((L) => L.name === 'lobby')) liftLayer = makeLayer('lobby');
      if (!on && liftLayer) { killLayer(liftLayer, 0.4); liftLayer = null; }
    },
    /** Pro ladění: stav zvukového systému. */
    debug() { return { state: ctx && ctx.state, room: roomId, layers: layers.map((L) => L.name), lift: !!liftLayer, ctx, master }; },
    setEnabled(b) { enabled = b; if (ctx) master.gain.setTargetAtTime(b ? volume * duck : 0, ctx.currentTime, 0.1); },
    setVolume(v) { volume = v; if (ctx && enabled) master.gain.setTargetAtTime(v * duck, ctx.currentTime, 0.1); },
  };
})();
