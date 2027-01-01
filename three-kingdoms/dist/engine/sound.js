/* A quiet pentatonic score and action cues. All sound is made locally. */
(function (W) {
  'use strict';
  const Context = window.AudioContext || window.webkitAudioContext;
  const notes = [110, 123.47, 146.83, 164.81, 185, 220, 246.94, 293.66, 329.63, 369.99, 440, 493.88, 587.33];
  const cues = {
    start: [2, 5, 7, 8, 10], plan: [5, 6, 8], win: [5, 7, 9, 10, 12],
    lose: [6, 5, 3, 1], end: [8, 7, 5], select: [7, 10], recruit: [3, 5, 7]
  };
  // Each phrase has its own rhythm, with space for the last string to ring.
  const phrases = [
    [[0, 5], [1.5, 7], [2, 8], [3, 10], [5, 8], [5.5, 7]],
    [[0, 9], [1, 8], [2.5, 7], [3, 5], [4, 6], [6, 3]],
    [[1, 2], [2, 5], [2.5, 6], [4, 7], [5, 10], [5.5, 9], [6, 7]],
    [[0, 8], [1, 6], [1.5, 5], [3.5, 3], [4, 2]]
  ];
  let ctx, bus, noise, timer, bar = 0;

  W.silence = function () {
    clearTimeout(timer);
    if (!ctx) return;
    bus.gain.value = 0;
    ctx.close().catch(() => {});
    ctx = bus = noise = null;
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) W.silence(); });
  window.addEventListener('pagehide', W.silence);

  function open() {
    ctx = new Context();
    bus = ctx.createGain();
    bus.gain.value = .55;
    bus.connect(ctx.destination);
    const delay = ctx.createDelay(), echo = ctx.createGain();
    delay.delayTime.value = .176;
    echo.gain.value = .13;
    bus.connect(delay).connect(echo).connect(ctx.destination);
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .16), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    timer = setTimeout(music, 2100);
  }

  // Each voice has a finite lifetime, including notes scheduled for later in a bar.
  function voice(t, hz, volume, duration, bend = 1, attack = .004) {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.frequency.setValueAtTime(hz * bend, t);
    if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(hz, t + .098);
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(volume, t + attack);
    env.gain.exponentialRampToValueAtTime(.00001, t + duration);
    osc.connect(env).connect(bus);
    osc.start(t); osc.stop(t + duration);
  }
  function pluck(t, n, level) {
    const hz = notes[n];
    voice(t, hz, level, 2.1, 1.009);
    voice(t, hz * 2.002, level * .5, 1.1);
    voice(t, hz * 3.013, level * .32, .54);
    voice(t, hz * 5.03, level * .14, .16);
    voice(t + .012, hz * .997, level * .2, 2.7);
  }
  function music() {
    if (!ctx || document.hidden || !W.sound) return W.silence();
    if (ctx.state === 'running') {
      const t = ctx.currentTime + .04, root = notes[[2, 1, 0, 2][bar % 4]];
      voice(t, root, .027, 10, 1, 2);
      voice(t, root * 1.501, .017, 9, 1, 2.3);
      voice(t, root * 1.006, .012, 8, 1, 1.6);
      for (const [beat, n] of phrases[bar % phrases.length]) {
        pluck(t + beat * .83, n, beat % 1 ? .029 : .043);
      }
      bar++;
    }
    timer = setTimeout(music, 8000);
  }

  function strike(t, hz, level) {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
    source.buffer = noise;
    filter.type = 'bandpass'; filter.frequency.value = hz;
    env.gain.setValueAtTime(level, t);
    env.gain.exponentialRampToValueAtTime(.0001, t + .145);
    source.connect(filter).connect(env).connect(bus);
    source.start(t);
  }
  function drum(t, level) {
    strike(t, 680, level * .45);
    voice(t, 75, level, .62, 1.85);
    voice(t, 121, level * .42, .42, 1.32);
  }
  W.hoofSound = function (front, lead, strength) {
    if (!ctx || !W.sound || document.hidden || ctx.state !== 'running') return;
    const t = ctx.currentTime + .005, level = strength * (lead ? .053 : .076);
    voice(t, (front ? 138 : 101) + (lead ? 8 : 0), level, .23, 1.23);
    voice(t, front ? 87 : 62, level * .71, .29, 1.12);
    strike(t, front ? 1070 : 690, level * 1.3);
  };
  // One bronze bell.
  W.chime = function (hz) {
    if (!W.sound || !Context || document.hidden) return;
    if (!ctx) { try { open(); } catch (_) { return; } }
    const t = ctx.currentTime + .005;
    voice(t, hz, .12, 1.5, 1); voice(t, hz * 2.76, .035, .7, 1); voice(t, hz * .5, .05, 1.9, 1);
  };
  W.play = function (cue) {
    if (!W.sound || !Context || document.hidden || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
    if (!ctx) { try { open(); } catch (_) { W.silence(); return; } }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    const t = ctx.currentTime + .005;
    if (cue === 'click') {
      voice(t, 550, .055, .092); voice(t, 850, .026, .05);
    } else if (cue === 'charge') {
      [0,.14,.28].forEach((dt,i)=>{drum(t+dt,i===1?.118:.08);strike(t+dt,550,.06);});
    } else if (cue === 'cue') {
      voice(t,1175,.055,.14);voice(t+.04,1760,.041,.16);
    } else if (cue === 'break') {
      strike(t,740,.15);strike(t+.069,1480,.14);strike(t+.146,2600,.1);
      drum(t+.2,.24);voice(t+.16,441,.06,.56,1.42);
    } else if (cue === 'march') {
      [0, .082, .235, .32].forEach((dt, i) => drum(t + dt, i % 2 ? .08 : .12));
    } else if (cue === 'drums' || cue === 'battle') {
      drum(t, .22); drum(t + .17, .13); drum(t + .33, .26);
      if (cue === 'battle') pluck(t + .35, 2, .1);
    } else if (cue === 'steel') {
      strike(t, 1800, .075);
      voice(t, 885+Math.random()*200, .022, .29);
      strike(t+.082, 980, .06);
    } else if (cue === 'swish') {
      strike(t, 900, .05); strike(t + .05, 1700, .045);
    } else if (cue === 'arrows') {
      for(let i=0;i<8;i++){
        strike(t+i*.035,1850+i*230,.087);
        voice(t+i*.04,540+i*40,.016,.25,1.8);
      }
    } else if (cue === 'hit') {
      drum(t, .23); strike(t, 2400, .19);
      [745, 1237, 1987].forEach((hz, i) => voice(t, hz, .047 / (i + 1), .53, 1.03));
    } else if (cues[cue]) {
      cues[cue].forEach((n, i) => pluck(t + i * (cue === 'lose' ? .24 : .119), n, cue === 'select' ? .052 : .092));
    }
  };
})(window.WARFARE);
