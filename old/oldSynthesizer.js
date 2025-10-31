const output = document.getElementById('output');
const enc = (s) =>
  btoa(
    JSON.stringify({
      i: s.instrument,
      s: s.scale,
      t: s.tempo | 0,
      d1: s.drumType,
      d2: s.drumType2,
      p: s.drumPattern,
      b: s.baseNote,
      h: s.harmony | 0,
      dd: s.doubleDrum,
      sc: s.scaleChange
    })
  );
const dec = (s) => {
  try {
    const d = JSON.parse(atob(s));
    return {
      instrument: d.i,
      scale: d.s,
      tempo: d.t,
      drumType: d.d1,
      drumType2: d.d2,
      drumPattern: d.p,
      baseNote: d.b,
      harmony: d.h,
      doubleDrum: d.dd,
      scaleChange: d.sc,
      measures: [],
      measureSFX: generateSFX()
    };
  } catch (e) {
    return null;
  }
};
const getStr = () => enc(defaultSettings);
const loadStr = (s) => {
  const d = dec(s);
  if (d) {
    playing && ((playing = 0), resetAudio());
    defaultSettings = d;
    playing = 1;
    newMeasure();
    return 1;
  }
  return 0;
};

const instruments = [
  "piano",
  "sine",
  "square",
  "sawtooth",
  "triangle",
  "organ",
  "bass",
  "bell",
  "pluck",
  "fm",
  "springy",
  "meow",
];

const drums = ["tick", "snare", "kick", "hat"];
const drumPatterns = ["syncopated", "breakbeat", "standard"];
let timeouts = [];

const scales = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  naturalMinor: [0, 2, 3, 5, 7, 8, 10],
  harmonicMinor: [0, 2, 3, 5, 7, 8, 11],
  melodicMinor: [0, 2, 3, 5, 7, 9, 11],
  pentatonicMajor: [0, 2, 4, 7, 9],
  pentatonicMinor: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  wholeTone: [0, 2, 4, 6, 8, 10],
  diminished: [0, 2, 3, 5, 6, 8, 9, 11], // Half-whole
  augmented: [0, 3, 4, 7, 8, 11], // Augmented hexatonic
  doubleHarmonic: [0, 1, 4, 5, 7, 8, 11], // Byzantine scale
  lydian: [0, 2, 4, 6, 7, 9, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10]
};

let defaultSettings = {
  instrument: "piano",
  scale: "chromatic",
  tempo: 120,
  scaleChange: 6,
  drumType: "kick",
  drumType2: "snare",
  harmony: false,
  baseNote: 60,
  drumPattern: "standard",
  measures: [],
  measureSFX: [, , 186, , 0.2, 0.06, , , -3, 8, , , , , , 0.1, , 0.63, 0.04],
  doubleDrum: 1
};

const generateSFX = () => {
  const R = (a = 1, b = 0) => Math.random() * (a - b) + b;

  const arr = [
    0.1, // [0] volume
    2, // [1] randomness (default 0.05)
    R(10, 480), // [2] frequency – Hz (default 220)
    0.1, // [3] attack – s (default 0)
    0.3, // [4] sustain – s (default 0)
    0.1, // [5] release – s (default 0.1)
    R(5) | 0, // [6] shape index (0–7) (default 0)
    R(1, 10), // [7] shapeCurve (default 1)
    R() < 0.35 ? undefined : R(40) - 30, // [8] slide – semitones (default 0)
    R() < 0.35 ? undefined : R(80) - 50, // [9] deltaSlide – semitones/s (default 0)
    R() < 0.35 ? undefined : R(20) - 30, // [10] pitchJump – semitones (default 0)
    R() < 0.5 ? undefined : R(1), // [11] pitchJumpTime – s (default 0)
    R() < 0.2 ? R(1) : undefined, // [12] repeatTime – s (default 0)
    R() < 0.2 ? R(0.3) : undefined, // [13] noise level (default 0)
    R() < 0.2 ? R(0.3) : undefined, // [14] modulation index (default 0)
    R() < 0.2 ? R(0.3) : undefined, // [15] bitCrush amount (default 0)
    R() < 0.2 ? R(0.3) : undefined, // [16] delay – s (default 0) // [17] sustainVolume (default 1) // [18] decay – s (default 0) // [19] tremolo rate – Hz (default 0)
    ,
    ,
    ,
    600 // [20] filter cutoff – Hz (default 0)
  ];

  // Trim any trailing undefined or 0 slots
  while (arr[arr.length - 1] === 0 || arr[arr.length - 1] === undefined)
    arr.pop();

  // Replace explicit defaults with undefined so ZzFX applies its own defaults
  const defaults = [1, 0.05, 220, 0, 0, 0.1, 0, 1];
  return arr.map((v, i) =>
    v === undefined || v === defaults[i] ? undefined : +v.toFixed(4)
  );
};

const newSettings = () => {
  const tempo = Math.random() * 70 + 40;
  defaultSettings = {
    ...defaultSettings,
    instrument: instruments[~~(Math.random() * instruments.length)],
    scale: Object.keys(scales).sort(() => Math.random() - 0.5)[0],
    tempo,
    drumType: drums[~~(Math.random() * drums.length)],
    drumType2: drums[~~(Math.random() * drums.length)],
    baseNote: ~~(Math.random() * 60) + 40,
    drumPattern: drumPatterns[~~(Math.random() * drumPatterns.length)],
    doubleDrum: tempo < 60 ? 2 : 1,
    measures: [],
    measureSFX: generateSFX()
  };
};

const getFrequency = (
  { scale = "chromatic", degree = 1, octave = 4 },
  settings = defaultSettings
) => {
  const baseNote = settings.baseNote; // 0 = C4
  const scaleDegrees = scales[scale]; // semitone offsets
  const semitoneOffset = scaleDegrees[degree % scaleDegrees.length];
  const scaleLength = scaleDegrees.length;
  const octaveOffset = Math.floor(degree / scaleLength);
  const midiNote = baseNote + semitoneOffset + 12 * (octave - 4 + octaveOffset);

  return 440 * 2 ** ((midiNote - 69) / 12);
};

let audioContext = new AudioContext();
let audioBuffer;
let count = 0;

const createNewBuffer = (duration) => {
  if (audioContext && audioContext.state !== "closed") {
    audioContext.close();
  }
  audioContext = new AudioContext();
  audioBuffer = audioContext.createBuffer(
    1,
    Math.ceil(44100 * duration),
    44100
  );
  return audioBuffer;
};

const lerp = (a,b,x) => a + (b-a)*x;
const gauss = (x, mu, sigma) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2);

const synthFunction = (sampleIndex, frequency, settings = defaultSettings) => {
  const sampleRate = 44100;
  const durationInSamples = sampleRate;
  const t = sampleIndex / sampleRate;
  const u = Math.min(1, sampleIndex / durationInSamples); // 0..1 progress
  const omega = 2 * Math.PI * frequency;

  // Envelope shaping
  const attackTime = 0.02;
  const releaseTime = 0.02;
  const sustainLevel = 0.7;

  const attackSamples = Math.floor(attackTime * sampleRate);
  const releaseSamples = Math.floor(releaseTime * sampleRate);
  const sustainSamples = Math.max(
    0,
    durationInSamples - attackSamples - releaseSamples
  );

  let envelope;
  if (sampleIndex < attackSamples) {
    const a = sampleIndex / attackSamples;
    envelope = a * a; // smoother fade-in
  } else if (sampleIndex < attackSamples + sustainSamples) {
    envelope = sustainLevel;
  } else if (sampleIndex < durationInSamples) {
    const r = (sampleIndex - attackSamples - sustainSamples) / releaseSamples;
    envelope = sustainLevel * (1 - r) ** 2; // smoother fade-out
  } else {
    return 0;
  }

  let rawSample;

  switch (settings.instrument) {
      case "meow":
      case "springy": 
      // 1) Pitch glide in semitones: slight up then down
      let semi;
      if (u < 0.35) semi = lerp(-2, +6, u / 0.35);       // rise
      else          semi = lerp(+6, -7, (u - 0.35) / 0.65); // fall
      // tiny vibrato
      const vib = (settings.instrument === 'springy' ? 0.01 : 0.002) * Math.sin(2 * Math.PI * 5 * t);   // ±2% at 5 Hz
      const instFreq = frequency * Math.pow(2, (semi / 12)) * (1 + vib);

      // 2) Vowel formants morph (rough cat-ish: /i/ -> /aʊ/)
      const F1 = lerp(500, 900, u);   // formant 1 (Hz)
      const F2 = lerp(1800, 1100, u); // formant 2 (Hz)
      const BW1 = 120, BW2 = 180;     // bandwidths

      // 3) Build harmonic series, weight each harmonic by proximity to formants
      let s = 0, norm = 0;
      const H = 12; // number of harmonics (tradeoff cpu vs quality)
      for (let k = 1; k <= H; k++) {
        const hk = k * instFreq;
        const w = gauss(hk, F1, BW1) + 0.6 * gauss(hk, F2, BW2); // F2 softer
        s += w * Math.sin(2 * Math.PI * hk * t);
        norm += w;
      }
      s = norm > 0 ? s / norm : 0;

      // 4) Nasal/noisy onset for the 'm' (first ~60 ms)
      const mDur = 0.06; // seconds
      const mAmt = Math.max(0, 1 - t / mDur); // fades out quickly
      const mNoise = (Math.random() * 2 - 1) * 0.15 * mAmt;

      rawSample = 0.9 * s + mNoise;
      break;
      
    case "piano":
      const decay = Math.exp(-3 * t); // adjust to taste
      rawSample =
        decay *
        (0.6 * Math.sin(omega * t) + // fundamental
          0.4 * Math.sin(omega * t * 2.01) + // 2nd partial, slight detune
          0.3 * Math.sin(omega * t * 3.98) + // 4th partial, inharmonic
          0.2 * Math.sin(omega * t * 5.02) + // 5th partial
          0.15 * Math.sin(omega * t * 6.99)); // higher overtone
      break;

    case "sine":
      rawSample = Math.sin(omega * t);
      break;

    case "square":
      rawSample =
        (4 / Math.PI) *
        (Math.sin(omega * t) +
          (1 / 3) * Math.sin(3 * omega * t) +
          (1 / 5) * Math.sin(5 * omega * t));
      break;

    case "sawtooth":
      rawSample = 1.1 * (t * frequency - Math.floor(0.5 + t * frequency));
      break;

    case "triangle":
      rawSample =
        2 * Math.abs(2 * (t * frequency - Math.floor(t * frequency + 0.5))) - 1;
      break;

    case "organ":
      rawSample =
        0.6 * Math.sin(omega * t) +
        0.4 * Math.sin(omega * t * 2) +
        0.2 * Math.sin(omega * t * 4);
      break;

    case "bass":
      rawSample =
        1.5 * Math.sin(omega * t) * (1 - 0.5 * Math.sin(2 * Math.PI * t * 2));
      break;

    case "bell":
        let wsum = 0;
  let stum = 0;

  for (let i = 0; i < 10; i++) {
    const f = frequency * (i) * (0.5 + 0.501 * i); // micro-detune
    const a = 1 / (1 + 0.7 * i);                       // amplitude roll-off
    const d = Math.exp((-3 - (i * 0.2)) * t);                // per-mode decay
    stum += a * Math.sin(2 * Math.PI * f * t) * d;
    wsum += a;
  }
  rawSample = (wsum ? stum / wsum : 0);
      break;

    case "pluck":
      rawSample =
        Math.sin(omega * t) *
        Math.exp(-6 * t) *
        (1 + 0.3 * Math.sin(omega * t * 3));
      break;

    case "fm":
      const modulator = Math.sin(2 * Math.PI * frequency * 2 * t) * 100;
      rawSample = 0.25 * Math.sin(2 * Math.PI * frequency * t + modulator);
      break;

    default:
      rawSample = Math.sin(omega * t);
      break;
  }

  let sample = envelope * rawSample * 0.35;
  if (!Number.isFinite(sample)) sample = 0;
  sample = Math.max(-1, Math.min(1, sample));

  return sample;
};

const addNoteToBuffer = (noteObject, settings = defaultSettings) => {
  const { degree, octave, duration } = noteObject;

  if (degree === null || audioBuffer === null) {
    return; // Skip adding any sound to the buffer
  }

  noteObject.scale = settings.scale;
  const frequency = getFrequency(noteObject);

  const lengthInSamples = Math.floor(44100 * duration * (60 / settings.tempo));
  const startSample = Math.floor(audioContext.currentTime * 44100);
  const D = [];

  for (let i = 0; i < lengthInSamples; i++) {
    const decay = i < 88 ? i / 88.2 : 1 - (i - 88.2) / (lengthInSamples - 88.2);
    D[i] = decay * synthFunction(i, frequency); // use piano/guitar synthesis
  }

  const bufferData = audioBuffer.getChannelData(0);

  for (let i = 0; i < lengthInSamples; i++) {
    const writeIndex = startSample + i;
    if (writeIndex < bufferData.length) {
      bufferData[writeIndex] += D[i]; // critical change: additive
    }
  }
};

let bufferSource;
let masterGain;

const makeReverbIR = (context, duration = 2, decay = 2) => {
  const sampleRate = context.sampleRate;
  const length = duration * sampleRate;
  const ir = context.createBuffer(2, length, sampleRate);

  for (let channel = 0; channel < 2; channel++) {
    const data = ir.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      // white noise * exponential decay
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return ir;
};

const startPlayback = (settings = defaultSettings) => {
  return new Promise((resolve, reject) => {
    if (!audioContext || !audioBuffer) {
      reject("Audio context or buffer is missing.");
      return;
    }

    if (bufferSource) {
      bufferSource.stop(); // optional safety
      bufferSource.disconnect();
    }

    bufferSource = audioContext.createBufferSource();
    bufferSource.buffer = audioBuffer;
    masterGain = audioContext.createGain();
    masterGain.gain.value =
      volumeSlier && volumeSlier.value ? parseFloat(volumeSlier.value) : 1; // global volume

    // convolver with inline IR
    const convolver = audioContext.createConvolver();
    const reverbDuration = 1.5;
    convolver.buffer = makeReverbIR(audioContext, reverbDuration, 3); // keeping these consistant w/o settings

    // dry path (optional: include lowpass here too)
    bufferSource.connect(masterGain);

    // wet path with filter
    bufferSource.connect(convolver);
    convolver.connect(masterGain);

    masterGain.connect(audioContext.destination);
    const duration = audioBuffer.length / audioContext.sampleRate;

    bufferSource.start();

    // create a new buffer after playback
    timeouts.push(
      setTimeout(() => {
        resolve();
      }, duration * 1000)
    );
  });
};

const bpmToMilliseconds = (bpm) => 60000 / bpm;

const addDrumToBuffer = (timeOffset, settings = defaultSettings) => {
  if (settings.drumType === null || audioBuffer === null) {
    return;
  }
  const sampleRate = 44100;
  const bufferData = audioBuffer.getChannelData(0);

  const duration = 0.1; // up to 100 ms per drum hit
  const length = Math.floor(sampleRate * duration);

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let env = 1;
    let sample = 0;

    switch (settings.drumType) {
      case "kick":
        env = Math.exp(-140 * t);
        sample = 2 * Math.sin(2 * Math.PI * 150 * t * Math.exp(-30 * t)) * env;
        sample *= 1.5;
        break;

      case "snare":
        env = Math.exp(-20 * t);
        const noise = Math.random() * 2 - 1;
        sample = (0.5 * noise + 0.5 * Math.sin(2 * Math.PI * 200 * t)) * env;
        sample *= 0.3;
        break;

      case "hat":
        env = Math.exp(-60 * t);
        sample = (Math.random() * 2 - 1) * env * (t % 0.002 < 0.001 ? 1 : 0);
        sample *= 0.7;
        break;

      case "tick":
      default:
        env = Math.exp(-40 * t);
        sample = (Math.random() * 2 - 1) * env;
        sample *= 0.5;
        break;
    }

    if (!Number.isFinite(sample)) sample = 0;
    sample = Math.max(-1, Math.min(1, sample));

    const idx = timeOffset + i;
    if (idx < bufferData.length) bufferData[idx] += sample * 0.5;
  }
};

const addDrumLoop = (settings = defaultSettings) => {
  const tempo = settings.tempo * settings.doubleDrum || 1;
  const samplesPerBeat = Math.floor(
    ((0.5 * bpmToMilliseconds(tempo)) / 1000) * 44100
  );
  const offsetShift = ~~(0.2 * (bpmToMilliseconds(tempo) / 1000) * 44100);

  for (let i = 0; i < 200; i++) {
    let offset = i * samplesPerBeat;

    switch (settings.drumPattern) {
      case "syncopated":
        // Kick on 0, 12, 24, 36 (on-beat)
        if (i % 12 === 0) {
          addDrumToBuffer(offset, {
            ...settings,
            drumType: settings.drumType
          });
        }

        // Snare slightly off-beat (syncopation)
        if (i % 12 === 6) {
          addDrumToBuffer(offset, {
            ...settings,
            drumType: settings.drumType2
          });
        }
        break;

      case "breakbeat":
        if (i % 4 === 0) {
          addDrumToBuffer(offset, {
            ...settings,
            drumType: settings.drumType
          });
        }
        if (i % 8 === 5) {
          addDrumToBuffer(offset + samplesPerBeat, {
            ...settings,
            drumType: settings.drumType2
          });
        }
        if (i % 16 === 15) {
          addDrumToBuffer(offset - offsetShift, {
            ...settings,
            drumType: settings.drumType
          });
        }
        break;

      case "standard":
      default:
        addDrumToBuffer(offset, {
          ...settings,
          drumType: i % 2 === 0 ? settings.drumType : settings.drumType2
        });

        if (i % 8 === 0) {
          addDrumToBuffer(offset - offsetShift, {
            ...settings,
            drumType: i % 2 === 0 ? settings.drumType : settings.drumType2
          });
        }
        break;
    }
  }
};

const playMeasure = async (measure, settings = defaultSettings) => {
  const interval = bpmToMilliseconds(settings.tempo);
  let currentTime = 0;

  // Calculate total duration of the measure
  const rawDuration = Math.ceil(measure.reduce((acc, note) => acc + note.duration, 3));
  const totalDuration = (interval * 0.005 + Math.ceil(rawDuration * 4) / 4);

  // Create a new buffer for this measure
  createNewBuffer(totalDuration * (60 / settings.tempo));
  
  console.log(settings.instrument);

  measure.forEach((note) => {
    let timeoutDelay;
    timeoutDelay = currentTime + interval * note.duration;
    if (!settings.harmony) {
      timeouts.push(
        setTimeout(() => {
          addNoteToBuffer({ ...note }, settings);
        }, timeoutDelay)
      );
    } else {
      for (let i = 1; i < 3; i++) {
        timeoutDelay = currentTime + interval * (note.duration * i);
        timeouts.push(
          setTimeout(() => {
            addNoteToBuffer({ ...note, degree: note.degree + i * 3 }, settings);
            if (note.degree !== null) {
              addNoteToBuffer(
                {
                  ...note,
                  octave: note.octave - 1,
                  duration: note.duration + 0.2
                },
                settings
              );
            }
          }, timeoutDelay)
        );
      }
    }
    currentTime = timeoutDelay;
  });

  addDrumLoop(settings);

  settings.harmony = Math.random() > 0.5;
};

const newMotifMeasure = (settings) => {
  const noteSpread = 8;
  const base = ~~(Math.random() * noteSpread);
  const oct = [2, 3, 4, 5];

  const types = {
    ascend: [0, 2, 4, 5],
    descend: [5, 4, 2, 0],
    arch: [0, 3, 5, 2],
    zigzag: [0, 5, 1, 4],
    cascade: [0, 1, 2, 4],
    skip_steps: [0, 2, 1, 3],
    drone_pulse: [0, 0, 2, 0],
    minor_turn: [3, 5, 4, 2],
    ascent_twist: [0, 2, 3, 6],
    descending_triplet: [5, 3, 1, 0]
  };

  const rhythmPatterns = [
    [...new Array(10)].map(a => 0.25),
    [0.5, 0.5, 0.25, 0.75],
    [0.25, 0.25, 0.25, 0.25, 1],
    [4, 2, 2],
    [0.75, 0.25, 0.5, 0.5],
    [0, 2, 0, 2],
    [1, 2, 1, 4]
  ];

  const typeKeys = Object.keys(types);
  const seq = types[typeKeys[~~(Math.random() * typeKeys.length)]];
  const rhythm = rhythmPatterns[~~(Math.random() * rhythmPatterns.length)];
  const articulation = 1; //Math.random() < 0.5 ? 0.8 : 1;

  const note = (d, o, t = 0.5) =>
    Math.random() < 0.25
      ? { degree: null, octave: null, duration: t }
      : { degree: d, octave: o, duration: t };

  const motif = seq.map((s, i) =>
    note(
      (base + s + noteSpread) % noteSpread,
      oct[~~(Math.random() * oct.length)],
      rhythm[i % rhythm.length] * articulation
    )
  );

  // Add some rests at the end with a small probability
  if (Math.random() < 0.3) {
    const restCount = ~~(Math.random() * 3) + 1;
    for (let i = 0; i < restCount; i++) {
      motif.push({
        degree: null,
        octave: null,
        duration: 0.25 + Math.random() * 0.5
      });
    }
  }

  // Optionally mirror the motif
  if (Math.random() < 0.4) {
    const mirror = motif.map((n, i) =>
      n.degree == null
        ? n
        : note(
            Math.random() > 0.5
              ? base - (n.degree - base)
              : n.degree + (i % 2 ? -1 : 1),
            n.octave,
            n.duration
          )
    );
    return motif.concat(mirror);
  }

  return motif;
};

const newMeasure = async (settings = defaultSettings) => {
  if (!playing) {
    return;
  }
  if (settings.measures.length === 0) {
    // Predefined melodic motifs
    for (let i = 0; i < 5; i++) {
      settings.measures.push(newMotifMeasure(settings));
    }
  }

  let measure = settings.measures[count % settings.measures.length];
  playMeasure(measure);

  const totalDuration = measure.reduce(
    (o, n) => o + (n.degree !== null ? n.duration : 0),
    0
  );

  // extra melody bumps
  if (Math.random() > 0.5 && totalDuration < 2) {
    const extra = [...new Array(8)]
      .map((a) => [
        {
          degree: 2,
          octave: 2,
          duration: 0.25
        },
        {
          degree: null,
          octave: null,
          duration: 0.25
        }
      ])
      .flat();

    extra[7] = {
      degree: null,
      octave: null,
      duration: 1
    };
    playMeasure(extra);
  }

  settings.measureSFX[0] = settings.volume === undefined ? 0.2 : settings.volume * 0.25;
  try {
    zzfx(...settings.measureSFX);
  } catch (e) {
    settings.measureSFX = generateSFX();
  }
  await startPlayback(settings);
  if (!playing) return;
  settings.measureSFX[0] = settings.volume === undefined ? 0.2 : settings.volume * 0.25;
  try {
    zzfx(...settings.measureSFX);
  } catch (e) {
    settings.measureSFX = generateSFX();
  }

  // repeat motif a second time
  await startPlayback(settings);
  newMeasure();
  count++;
  if (count > defaultSettings.scaleChange) {
    defaultSettings.scale = Object.keys(scales).sort(
      () => Math.random() - 0.5
    )[0];
    count = 0;
  }
};

let playing = false;

// Helper function to reset audio state
const resetAudio = () => {
  timeouts.forEach((t) => clearTimeout(t));
  timeouts = [];
  if (audioContext) {
    audioContext.close();
    audioContext = null;
  }
  audioContext = new AudioContext();
  if (bufferSource) {
    bufferSource.stop();
    bufferSource.disconnect();
  }
  audioBuffer = null;
  createNewBuffer(1);
  count = 0;
};

const previous = document.getElementById("previous");
document.getElementById("btn3").addEventListener("click", async () => {
  playing = !playing;
  if (!playing) {
    resetAudio();
    newSettings();
    return;
  }
  output.value = getStr(defaultSettings);

  // Start playing from first new measure
  // loop new measures until !playing
  newMeasure();
});

document.getElementById('loader').addEventListener("click", () => {
  const settings = output.value;
  if (settings.length) {
    loadStr(settings);
  }
});

document.getElementById("double-time").addEventListener("click", () => {
  resetAudio();
  defaultSettings.tempo *= 2;
  newMeasure();
});

document.getElementById("half-time").addEventListener("click", () => {
  resetAudio();
  defaultSettings.tempo *= 0.5;
  newMeasure();
});

const volumeSlier = document.getElementById("volume-slide");
volumeSlier.addEventListener("input", () => {
  defaultSettings.volume = parseFloat(volumeSlier.value);
  if (masterGain) {
    masterGain.gain.setValueAtTime(
      parseFloat(volumeSlier.value),
      audioContext.currentTime
    );
  }
});
