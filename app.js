const TOTAL_DURATION = 115; // segundos totales (~2 minutos)

const SCENES = [
  {
    id: 0,
    start: 0,
    end: 5,
    badge: "EXTERIOR DEL CINE • ALFOMBRA ROJA",
    motion: (p) => ({
      scale: 1.0 + p * 0.16,
      x: Math.sin(p * Math.PI) * -0.6,
      y: Math.sin(p * Math.PI * 2) * 0.45,
      rot: 0,
    }),
  },
  {
    id: 1,
    start: 5,
    end: 10,
    badge: "PASARELA VIP • ENTRE BARANDAS",
    motion: (p) => ({
      scale: 1.02 + p * 0.2,
      x: Math.sin(p * Math.PI * 2) * 0.7,
      y: Math.cos(p * Math.PI * 3) * 0.4,
      rot: Math.sin(p * Math.PI * 2) * 0.35,
    }),
  },
  {
    id: 2,
    start: 10,
    end: 107,
    badge: "PRESENTADOR EN VIVO • INTRO Y RECOMENDACIÓN",
    motion: (p, t, speakingEnergy) => {
      const breath = Math.sin(t * 2.0) * 0.25;
      const gestureX = speakingEnergy * Math.sin(t * 4.2) * 0.5;
      const gestureY = speakingEnergy * Math.cos(t * 5.4) * 0.35;
      const headTilt = speakingEnergy * Math.sin(t * 2.9) * 0.6;
      return {
        scale: 1.03 + Math.sin(p * Math.PI) * 0.06 + speakingEnergy * 0.015,
        x: gestureX,
        y: breath + gestureY,
        rot: headTilt,
      };
    },
  },
  {
    id: 3,
    start: 107,
    end: 115,
    badge: "ESTRENO • UN ÁNGEL ENAMORADO",
    motion: (p) => ({
      scale: 1.04 + p * 0.14,
      x: 0,
      y: -p * 0.8,
      rot: 0,
    }),
  },
];

const DIALOGUE_CUES = [
  {
    id: "cue1",
    start: 10.4,
    end: 16.5,
    text: "¡Buenas noches y bienvenidos a esta función especial! Preparen sus pochoclos bien calentitos.",
  },
  {
    id: "cue2",
    start: 16.5,
    end: 24.0,
    text: "Hoy nos reunimos en la alfombra roja para disfrutar de un verdadero clásico romántico: Un ángel enamorado.",
  },
  {
    id: "cue3",
    start: 24.0,
    end: 32.5,
    text: "Estrenada en 1998, la película nos transporta a Los Ángeles con una atmósfera poética, luminosa y cargada de emoción.",
  },
  {
    id: "cue4",
    start: 32.5,
    end: 41.5,
    text: "La historia sigue a Seth, un ángel que observa y acompaña en silencio a las personas en sus momentos más difíciles.",
  },
  {
    id: "cue5",
    start: 41.5,
    end: 50.5,
    text: "Todo cambia cuando conoce a Maggie, una brillante cirujana que lucha cada día por salvar vidas y sentir el mundo con intensidad.",
  },
  {
    id: "cue6",
    start: 50.5,
    end: 59.5,
    text: "Seth queda fascinado por algo que él nunca pudo experimentar: el sabor de una fruta, la brisa del mar y la calidez del tacto humano.",
  },
  {
    id: "cue7",
    start: 59.5,
    end: 68.5,
    text: "¿Por qué se las recomiendo especialmente? Porque habla del valor de elegir con el corazón, incluso sabiendo que todo es fugaz.",
  },
  {
    id: "cue8",
    start: 68.5,
    end: 78.0,
    text: "Además, cuenta con una fotografía inolvidable de amaneceres frente al océano y una banda sonora que acompaña cada mirada.",
  },
  {
    id: "cue9",
    start: 78.0,
    end: 87.5,
    text: "Las actuaciones transmiten ternura y vulnerabilidad, logrando que te preguntes qué harías tú por sentir un solo instante de amor verdadero.",
  },
  {
    id: "cue10",
    start: 87.5,
    end: 97.5,
    text: "Es una película ideal para ver sin apuro, dejarse llevar por la música y disfrutar con el paquete de pochoclos en mano.",
  },
  {
    id: "cue11",
    start: 97.5,
    end: 106.8,
    text: "Así que apaguen los celulares, acomódense en sus butacas... ¡con ustedes, Un ángel enamorado! Que comience la función.",
  },
];

const sceneEls = [...document.querySelectorAll(".scene")];
const sceneBadge = document.getElementById("sceneBadge");
const dialogueOverlay = document.getElementById("dialogueOverlay");
const subtitleText = document.getElementById("subtitleText");
const voiceMeter = document.getElementById("voiceMeter");
const theaterEl = document.querySelector(".theater");
const presenterVideo = document.getElementById("presenterVideo");
const goToMovieBtn = document.getElementById("goToMovieBtn");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const movieTitleCard = document.getElementById("movieTitleCard");
const lightLeak = document.getElementById("lightLeak");
const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");
const playPauseBtn = document.getElementById("playPauseBtn");
const rewindBtn = document.getElementById("rewindBtn");
const forwardBtn = document.getElementById("forwardBtn");
const restartBtn = document.getElementById("restartBtn");
const muteBtn = document.getElementById("muteBtn");
const timeline = document.getElementById("timeline");
const timelineFill = document.getElementById("timelineFill");
const timecode = document.getElementById("timecode");
const voiceSelect = document.getElementById("voiceSelect");

let currentTime = 0;
let isPlaying = false;
let isMuted = false;
let lastFrameTs = null;
let activeSceneId = -1;
let spokenCues = new Set();
let voices = [];
let audioCtx = null;
let ambientGain = null;
let themeTimer = null;
let speechPulse = 0; // energía de habla en tiempo real (0..1)

// --- Voces en español (priorizando voz masculina) ---
function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  const all = window.speechSynthesis.getVoices();
  const spanish = all.filter((v) => v.lang.toLowerCase().startsWith("es"));
  voices = spanish.length ? spanish : all;

  voiceSelect.innerHTML = "";
  voices.forEach((v, idx) => {
    const opt = document.createElement("option");
    opt.value = idx;
    opt.textContent = `${v.name.replace(/Microsoft |Google /g, "")} (${v.lang})`;
    voiceSelect.appendChild(opt);
  });

  const maleHints = ["tomas", "tomás", "alonso", "pablo", "jorge", "diego", "raul", "raúl", "alvaro", "álvaro", "enrique", "carlos", "male", "hombre"];
  const preferredIdx = voices.findIndex((v) =>
    maleHints.some((h) => v.name.toLowerCase().includes(h))
  );
  if (preferredIdx >= 0) {
    voiceSelect.value = String(preferredIdx);
  }
}

if ("speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

function speakLine(text) {
  if (isMuted || !("speechSynthesis" in window)) return;
  const utter = new SpeechSynthesisUtterance(text);
  const selected = voices[Number(voiceSelect.value)];
  if (selected) utter.voice = selected;
  utter.lang = selected ? selected.lang : "es-AR";
  utter.rate = 0.96;
  utter.pitch = 0.9;
  utter.onboundary = () => {
    speechPulse = 1.0;
  };
  utter.onstart = () => {
    speechPulse = 0.85;
  };
  utter.onend = () => {
    speechPulse = 0;
  };
  window.speechSynthesis.speak(utter);
}

// --- Tema musical romántico de cine desde el segundo 0 (estilo balada 6/8) ---
function playPianoNote(freq, startAt, duration, vol = 0.25) {
  if (!audioCtx || !ambientGain) return;
  const osc = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, startAt);
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, startAt);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(1600, startAt);
  filter.frequency.exponentialRampToValueAtTime(480, startAt + duration);

  noteGain.gain.setValueAtTime(0.0001, startAt);
  noteGain.gain.linearRampToValueAtTime(vol, startAt + 0.03);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);

  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(noteGain);
  noteGain.connect(ambientGain);

  osc.start(startAt);
  osc2.start(startAt);
  osc.stop(startAt + duration + 0.05);
  osc2.stop(startAt + duration + 0.05);
}

function startAmbientAudio() {
  if (audioCtx) {
    if (audioCtx.state === "suspended") audioCtx.resume();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;

  audioCtx = new AudioContext();
  ambientGain = audioCtx.createGain();
  ambientGain.gain.value = isMuted ? 0 : 0.16;
  ambientGain.connect(audioCtx.destination);

  // Progresión romántica en 6/8 inspirada en la banda sonora de Un ángel enamorado (D - Em - G / Bm - A - G)
  const progression = [
    [146.83, 220.0, 293.66, 369.99, 293.66, 220.0], // D
    [164.81, 246.94, 329.63, 392.0, 329.63, 246.94], // Em
    [196.0, 246.94, 293.66, 392.0, 293.66, 246.94], // G
    [123.47, 185.0, 246.94, 293.66, 246.94, 185.0], // Bm
    [110.0, 164.81, 220.0, 277.18, 220.0, 164.81], // A
    [196.0, 246.94, 293.66, 392.0, 293.66, 246.94], // G
  ];

  let step = 0;
  const stepMs = 340;

  const scheduleStep = () => {
    if (!audioCtx || !isPlaying) return;
    const bar = Math.floor(step / 6) % progression.length;
    const beat = step % 6;
    const now = audioCtx.currentTime + 0.02;
    const freq = progression[bar][beat];
    playPianoNote(freq, now, beat === 0 ? 1.8 : 1.0, beat === 0 ? 0.34 : 0.18);
    // Nota de bajo cálida en el primer tiempo de cada compás
    if (beat === 0) {
      playPianoNote(freq / 2, now, 2.1, 0.22);
    }
    step += 1;
  };

  scheduleStep();
  themeTimer = setInterval(scheduleStep, stepMs);
}

function triggerLightFlash() {
  lightLeak.classList.add("flash");
  setTimeout(() => lightLeak.classList.remove("flash"), 850);
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function renderAt(t) {
  const clamped = Math.min(TOTAL_DURATION, Math.max(0, t));
  const scene = SCENES.find((s) => clamped >= s.start && clamped < s.end) || SCENES[SCENES.length - 1];

  if (scene.id !== activeSceneId) {
    if (activeSceneId !== -1) triggerLightFlash();
    activeSceneId = scene.id;
    sceneEls.forEach((el, idx) => el.classList.toggle("active", idx === scene.id));
    sceneBadge.textContent = scene.badge;

    // Reproducir el video real del presentador al llegar y pausarlo al salir
    if (presenterVideo) {
      if (scene.id === 2) {
        presenterVideo.currentTime = 0;
        presenterVideo.muted = isMuted;
        if (isPlaying) presenterVideo.play().catch(() => {});
        if (ambientGain && !isMuted) ambientGain.gain.value = 0.035;
      } else {
        presenterVideo.pause();
        if (ambientGain && !isMuted) ambientGain.gain.value = scene.id === 3 ? 0.2 : 0.16;
      }
    }
  }

  const progress = Math.min(1, Math.max(0, (clamped - scene.start) / (scene.end - scene.start)));
  const m = scene.motion(progress, clamped, 0);
  if (scene.id !== 2) {
    sceneEls[scene.id].style.transform = `translate3d(${m.x}%, ${m.y}%, 0) rotate(${m.rot}deg) scale(${m.scale})`;
  }

  dialogueOverlay.classList.remove("visible");

  movieTitleCard.classList.toggle("visible", clamped >= 108.5);

  timelineFill.style.width = `${(clamped / TOTAL_DURATION) * 100}%`;
  timecode.textContent = `${formatTime(clamped)} / ${formatTime(TOTAL_DURATION)}`;
}

function tick(ts) {
  if (!lastFrameTs) lastFrameTs = ts;
  const dt = (ts - lastFrameTs) / 1000;
  lastFrameTs = ts;

  // Decaimiento suave del pulso de voz
  speechPulse = Math.max(0, speechPulse - dt * 2.2);

  if (isPlaying) {
    // Mientras se reproduce el video real del presentador, esperar a que termine antes de pasar a la película
    if (activeSceneId !== 2) {
      currentTime += dt;
    } else if (presenterVideo && !presenterVideo.paused && presenterVideo.duration) {
      const videoRatio = presenterVideo.currentTime / presenterVideo.duration;
      currentTime = 10 + videoRatio * (107 - 10);
    }
    if (currentTime >= TOTAL_DURATION) {
      currentTime = TOTAL_DURATION;
      isPlaying = false;
      playPauseBtn.textContent = "▶";
    }
    renderAt(currentTime);
  }
  requestAnimationFrame(tick);
}

// --- Partículas doradas y atmósfera de sala ---
const canvas = document.getElementById("particles");
const ctx = canvas.getContext("2d");
const motes = Array.from({ length: 42 }, () => ({
  x: Math.random(),
  y: Math.random(),
  r: 1 + Math.random() * 2.6,
  vy: -0.00035 - Math.random() * 0.0006,
  vx: (Math.random() - 0.5) * 0.00025,
  a: 0.18 + Math.random() * 0.45,
}));

function resizeCanvas() {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
}
window.addEventListener("resize", resizeCanvas);
resizeCanvas();

function drawParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const p of motes) {
    p.x += p.vx;
    p.y += p.vy;
    if (p.y < -0.05) p.y = 1.05;
    if (p.x < 0) p.x = 1;
    if (p.x > 1) p.x = 0;

    ctx.beginPath();
    ctx.arc(p.x * canvas.width, p.y * canvas.height, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(248, 212, 130, ${p.a})`;
    ctx.fill();
  }
  requestAnimationFrame(drawParticles);
}
requestAnimationFrame(drawParticles);

// --- Eventos de control ---
function startShow() {
  startOverlay.classList.add("hidden");
  startAmbientAudio();
  currentTime = 0;
  spokenCues.clear();
  isPlaying = true;
  playPauseBtn.textContent = "⏸";
  if (goToMovieBtn) {
  goToMovieBtn.addEventListener("click", () => {
    currentTime = 107;
    isPlaying = true;
    playPauseBtn.textContent = "⏸";
    renderAt(currentTime);
  });
}

renderAt(0);
}

startBtn.addEventListener("click", startShow);

playPauseBtn.addEventListener("click", () => {
  startAmbientAudio();
  if (currentTime >= TOTAL_DURATION) {
    startShow();
    return;
  }
  isPlaying = !isPlaying;
  playPauseBtn.textContent = isPlaying ? "⏸" : "▶";
  if (activeSceneId === 2 && presenterVideo) {
    if (isPlaying) presenterVideo.play().catch(() => {});
    else presenterVideo.pause();
  }
  if (!isPlaying && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
});

restartBtn.addEventListener("click", startShow);

muteBtn.addEventListener("click", () => {
  isMuted = !isMuted;
  muteBtn.textContent = isMuted ? "🔇" : "🔊";
  if (presenterVideo) presenterVideo.muted = isMuted;
  if (ambientGain) ambientGain.gain.value = isMuted ? 0 : (activeSceneId === 2 ? 0.035 : (activeSceneId === 3 ? 0.2 : 0.16));
  if (isMuted && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
});

if (presenterVideo) {
  presenterVideo.addEventListener("ended", () => {
    currentTime = 107;
    isPlaying = true;
    playPauseBtn.textContent = "⏸";
    renderAt(currentTime);
  });
}

function toggleFullscreen() {
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    if (theaterEl.requestFullscreen) theaterEl.requestFullscreen();
    else if (theaterEl.webkitRequestFullscreen) theaterEl.webkitRequestFullscreen();
  } else {
    if (document.exitFullscreen) document.exitFullscreen();
    else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
  }
}

if (fullscreenBtn) {
  fullscreenBtn.addEventListener("click", toggleFullscreen);
}

document.addEventListener("fullscreenchange", () => {
  if (fullscreenBtn) {
    fullscreenBtn.textContent = document.fullscreenElement ? "🗗" : "⛶";
  }
});

document.addEventListener("keydown", (e) => {
  if (document.activeElement?.tagName === "SELECT") return;
  if (e.key.toLowerCase() === "f") {
    toggleFullscreen();
  } else if (e.key === "ArrowRight") {
    seekTo(currentTime + 5);
  } else if (e.key === "ArrowLeft") {
    seekTo(currentTime - 5);
  }
});

function seekTo(targetTime) {
  const clamped = Math.min(TOTAL_DURATION, Math.max(0, targetTime));
  currentTime = clamped;
  spokenCues.clear();
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();

  if (clamped >= 10 && clamped < 107 && presenterVideo && presenterVideo.duration) {
    const ratio = (clamped - 10) / (107 - 10);
    presenterVideo.currentTime = Math.min(presenterVideo.duration - 0.1, Math.max(0, ratio * presenterVideo.duration));
  }
  renderAt(currentTime);
}

timeline.addEventListener("click", (e) => {
  const rect = timeline.getBoundingClientRect();
  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
  seekTo(ratio * TOTAL_DURATION);
});

if (rewindBtn) {
  rewindBtn.addEventListener("click", () => seekTo(currentTime - 10));
}

if (forwardBtn) {
  forwardBtn.addEventListener("click", () => seekTo(currentTime + 10));
}

document.querySelectorAll(".chapter").forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    currentTime = Number(btn.dataset.time);
    spokenCues.clear();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    renderAt(currentTime);
  });
});

if (goToMovieBtn) {
  goToMovieBtn.addEventListener("click", () => {
    currentTime = 107;
    isPlaying = true;
    playPauseBtn.textContent = "⏸";
    renderAt(currentTime);
  });
}

renderAt(0);
requestAnimationFrame(tick);
