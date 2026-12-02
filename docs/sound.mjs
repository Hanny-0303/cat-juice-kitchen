const melody = [72,76,79,76,74,77,81,77,71,74,79,74,72,76,79,null,
  76,79,84,79,77,81,84,81,74,77,83,77,76,74,72,null];
const bass = [48,50,43,48,48,53,55,48];

export function makeSound(readPreference, savePreference) {
  let context, musicBus, effectsBus, timer, step = 0, next = 0;
  const settings = {music: readPreference('music') !== 'off', effects: readPreference('effects') !== 'off'};
  function note(midi, time, duration, volume, type, bus, endMidi = midi) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    const frequency = pitch => 440 * 2 ** ((pitch - 69) / 12);
    oscillator.frequency.setValueAtTime(frequency(midi), time);
    oscillator.frequency.exponentialRampToValueAtTime(frequency(endMidi), time + duration);
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(volume, time + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
    oscillator.connect(gain).connect(bus);
    oscillator.start(time);
    oscillator.stop(time + duration + .02);
  }
  function schedule() {
    if (document.hidden || !settings.music || context.state !== 'running') return;
    if (next < context.currentTime) next = context.currentTime + .03;
    while (next < context.currentTime + .24) {
      const pitch = melody[step % melody.length];
      if (pitch) note(pitch, next, .24, .043, 'sine', musicBus);
      if (step % 4 === 0) note(bass[Math.floor(step / 4) % bass.length], next, .41, .044, 'triangle', musicBus);
      step++;
      next += .29;
    }
  }
  async function start() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!context) {
        context = new Audio();
        musicBus = context.createGain();
        effectsBus = context.createGain();
        musicBus.connect(context.destination);
        effectsBus.connect(context.destination);
        update();
      }
      await context.resume();
      if (!timer) timer = setInterval(schedule, 120);
    } catch { /* Play remains available if the browser blocks sound. */ }
  }
  function update() {
    if (!context) return;
    musicBus.gain.value = settings.music ? .55 : 0;
    effectsBus.gain.value = settings.effects ? .65 : 0;
  }
  function toggle(key) {
    settings[key] = !settings[key];
    savePreference(key, settings[key] ? 'on' : 'off');
    update();
  }
  function play(name) {
    if (!context || context.state !== 'running' || !settings.effects) return;
    const sounds = {
      pick: [[72,0,.11,.16,'sine',88]],
      fly: [[61,0,.21,.12,'sine',85]],
      press: [[53,0,.085,.20,'triangle',42],[88,.015,.045,.09,'square',57]],
      drip: [[84,0,.10,.14,'sine',73],[88,.12,.12,.11,'sine',76],[82,.27,.11,.08,'sine',71]],
      rotten: [[63,0,.23,.18,'triangle',42],[52,.17,.32,.15,'sawtooth',34]],
      exact: [[72,0,.24,.12],[76,.11,.24,.12],[79,.22,.25,.12],[84,.35,.5,.14]],
      close: [[76,0,.23,.11],[79,.14,.34,.12]],
      miss: [[67,0,.17,.15,'triangle'],[62,.18,.19,.13,'triangle'],[55,.37,.29,.11,'triangle']],
      peek: [[77,0,.09,.08],[81,.09,.15,.09]]
    };
    for (const [pitch,offset,duration,volume,type='sine',end=pitch] of sounds[name]) {
      note(pitch, context.currentTime + offset, duration, volume, type, effectsBus, end);
    }
  }
  return {start, settings, toggle, play};
}
