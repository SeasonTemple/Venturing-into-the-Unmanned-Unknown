// Local wind, river and footfall layers. Nothing plays without a user gesture.
export function ambience(button, signal) {
  let audio,
    enabled = false,
    bus,
    wind,
    water,
    leaves,
    foot,
    radio,
    motor,
    insects,
    steps = 0;
  const listen = { signal };
  function start() {
    audio = new AudioContext();
    bus = audio.createGain();
    bus.gain.value = 0;
    bus.connect(audio.destination);
    const buf = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    function layer(freq, q) {
      const source = audio.createBufferSource(),
        filter = audio.createBiquadFilter(),
        gain = audio.createGain(),
        pan = audio.createStereoPanner();
      source.buffer = buf;
      source.loop = true;
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      filter.Q.value = q;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(pan).connect(bus);
      source.start(0, Math.random() * 4);
      return { f: filter.frequency, g: gain.gain, p: pan.pan };
    }
    wind = layer(225, 0.61);
    water = layer(1030, 1.15);
    leaves = layer(3450, 0.84);
    foot = layer(230, 0.49);
    radio = layer(1520, 7);
    motor = layer(180, 9);
    insects = layer(4550, 16);
  }
  function volume() {
    if (bus) bus.gain.setTargetAtTime(enabled && !document.hidden ? 0.31 : 0, audio.currentTime, 0.12);
  }
  button.addEventListener(
    'click',
    () => {
      if (!audio) start();
      enabled = !enabled;
      audio.resume();
      volume();
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? '环境声开' : '环境声关';
    },
    listen,
  );
  document.addEventListener('visibilitychange', volume, listen);
  signal.addEventListener(
    'abort',
    () => {
      if (!audio) return;
      enabled = false;
      volume();
      setTimeout(() => audio.close(), 600);
    },
    { once: true },
  );
  return (dt, time, gust, speed, bank, onGrass, heading, reception = 0, field) => {
    if (!enabled || !audio) return;
    const t = audio.currentTime;
    const drive = field?.speed || 0;
    motor.f.setTargetAtTime(135 + drive * 80, t, .055);
    motor.p.setTargetAtTime(field?.side || 0, t, .055);
    motor.g.setTargetAtTime(drive ? .46 * drive / (1 + field.range * .46) : 0, t, .045);
    const chirp = Math.max(0, Math.sin(time * 8) * Math.sin(time * 1.7));
    insects.g.setTargetAtTime((field?.nearbyReeds || 0) * chirp * .18, t, .05);
    const phase = time % 3.6;
    const pulse = phase < 0.16 || (phase > 0.36 && phase < 0.55);
    radio.g.setTargetAtTime(reception * (pulse ? 0.86 : 0.032), t, 0.018);
    wind.f.setTargetAtTime(165 + gust * 217, t, 0.18);
    wind.g.setTargetAtTime(0.14 + 0.22 * gust, t, 0.21);
    leaves.g.setTargetAtTime(0.014 + 0.031 * gust + (onGrass ? 0.016 * speed : 0), t, 0.09);
    water.g.setTargetAtTime((0.195 + 0.023 * Math.sin(time * 1.2)) / (1 + 0.07 * bank * bank), t, 0.14);
    water.p.setTargetAtTime(-0.66 * Math.cos(heading), t, 0.1);
    if (!field) steps += dt * speed;
    if (field ? field.footfall : steps > 1.47) {
      steps = 0;
      foot.f.setValueAtTime(field?.wet ? 1850 : onGrass ? 735 : 172, t);
      foot.g.cancelScheduledValues(t);
      foot.g.setValueAtTime(0.001, t);
      const impact = field?.wet ? .31 : onGrass ? .148 : .38;
      foot.g.linearRampToValueAtTime(impact * (field?.soft ? .42 : 1), t + .017);
      foot.g.exponentialRampToValueAtTime(0.0001, t + (field?.wet ? .32 : .21));
    }
  };
}
