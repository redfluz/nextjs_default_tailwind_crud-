type AudioContextConstructor = typeof AudioContext;

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext
    || (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  if (!Ctor) return null;
  try {
    if (!audioContext || audioContext.state === "closed") audioContext = new Ctor();
    return audioContext;
  } catch {
    audioContext = null;
    return null;
  }
}

export function enableMessageSound() {
  const context = getAudioContext();
  if (!context) return;
  try {
    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
    }
    // iOS Safari/Firefox mobile unlock: create and play a silent buffer during a user gesture.
    const buffer = context.createBuffer(1, 1, 22050);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(0);
  } catch {
    // Ignore audio unlock errors.
  }
}

function playTone(context: AudioContext) {
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const volume = context.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, now);
  oscillator.frequency.setValueAtTime(660, now + 0.11);
  volume.gain.setValueAtTime(0.0001, now);
  volume.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
  volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
  oscillator.connect(volume);
  volume.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.26);
}

export function playMessageSound() {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === "suspended") {
    // Some mobile browsers only allow resume after a user gesture.
    void context.resume().then(() => {
      if (audioContext === context && context.state === "running") playTone(context);
    }).catch(() => undefined);
    return;
  }
  if (context.state !== "running") return;
  playTone(context);
}
