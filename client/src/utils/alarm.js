// A warning beep made with the Web Audio API, so no sound file is needed.
// Call from a click handler: browsers only allow sound after a user action.
export function createAlarm() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return { stop() {} };

  const context = new AudioContext();
  const beep = () => {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.type = 'square';
    tone.frequency.value = 880;
    volume.gain.value = 0.15;
    tone.connect(volume).connect(context.destination);
    tone.start();
    tone.stop(context.currentTime + 0.35);
  };
  beep();
  const timer = setInterval(beep, 700);

  return {
    stop() {
      clearInterval(timer);
      if (context.state !== 'closed') context.close();
    },
  };
}
