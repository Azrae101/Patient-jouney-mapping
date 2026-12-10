// Background music for the game view: a short original chiptune, played live with the Web Audio API
// (no audio files, nothing taken from Stardew Valley). A bright tune at home, a slower and softer one
// during the hospital days. Off by default: browsers only allow sound after a click.
(function () {
  const btn = document.getElementById("musicBtn");
  if (!btn || !(window.AudioContext || window.webkitAudioContext)) { if (btn) btn.remove(); return; }

  const _ = null;
  // Each song: tempo, and 4 bars of [bass note, chord notes (4), melody (8 eighths)] as MIDI numbers.
  const SONGS = {
    home: {
      bpm: 96,
      bars: [
        [48, [60, 64, 67, 72], [76, _, 74, 72, 74, _, 67, _]],
        [45, [57, 60, 64, 69], [72, _, 71, 69, 67, _, 64, _]],
        [41, [53, 57, 60, 65], [65, 67, 69, _, 72, _, 69, _]],
        [43, [55, 59, 62, 67], [71, _, 67, _, 74, _, _, _]],
      ],
    },
    ward: {
      bpm: 70,
      bars: [
        [45, [57, 60, 64, 69], [76, _, _, _, 72, _, _, _]],
        [41, [53, 57, 60, 65], [77, _, _, _, 76, _, _, _]],
        [48, [55, 60, 64, 67], [79, _, 76, _, 72, _, _, _]],
        [40, [52, 56, 59, 64], [71, _, _, _, 68, _, _, _]],
      ],
    },
  };
  const ARP = [0, 1, 2, 3, 2, 1, 0, 1]; // which chord note plays on each eighth
  const HOSPITAL = (i) => { const st = stageOf(i); return st && /Hospital/i.test(st.name); };

  let ctx = null, master = null, timer = null, on = false;
  let song = "home", bar = 0, step = 0, nextTime = 0;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function note(m, t, len, type, vol, cutoff) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = hz(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    let out = g;
    if (cutoff) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = cutoff; g.connect(f); out = f; }
    o.connect(g); out.connect(master);
    o.start(t); o.stop(t + len + 0.02);
  }

  function schedule() {
    while (nextTime < ctx.currentTime + 0.15) {
      if (step === 0 && bar === 0) song = HOSPITAL(dayOf(T)) ? "ward" : "home"; // change tune only at the top of the loop
      const S = SONGS[song], eighth = 30 / S.bpm, [bass, chord, mel] = S.bars[bar];
      if (step === 0 || step === 4) note(bass - 12, nextTime, eighth * 3.5, "triangle", 0.16);
      note(chord[ARP[step]], nextTime, eighth * 0.9, "square", song === "ward" ? 0.018 : 0.025, 1400);
      if (mel[step] != null) note(mel[step], nextTime, eighth * (song === "ward" ? 3.5 : 1.6), "triangle", 0.09);
      nextTime += eighth;
      if (++step === 8) { step = 0; bar = (bar + 1) % 4; }
    }
  }

  function start() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
    }
    ctx.resume();
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.2);
    bar = 0; step = 0; nextTime = ctx.currentTime + 0.05;
    clearInterval(timer); timer = setInterval(schedule, 25);
  }
  function stop() {
    if (!ctx) return;
    master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15); // short fade out
    clearInterval(timer); timer = null;
  }
  function set(v) {
    on = v; btn.classList.toggle("on", on); btn.setAttribute("aria-pressed", on);
    btn.title = on ? "Music is on. Turn it off (M)" : "Music is off. Turn it on (M)";
    on ? start() : stop();
  }
  btn.onclick = () => set(!on);
  document.addEventListener("keydown", (e) => { if (e.key === "m" || e.key === "M") set(!on); });
  set(false);
})();
