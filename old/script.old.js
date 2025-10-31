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

const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

const tintinabuliRules = [
  "none", // Miror melody
  "T1", // – Closest below melody",
  "T2", // – Closest above melody",
  "T3", // – Fixed interval below",
  "T4", // – Fixed interval above",
  "T5", // – Nearest chord tone",
  "mirror", // – Reflect melody around tonic",
  "counter", // – Contrary motion"
];

const romanToDegree = {
  'I': 0, 'ii': 1, 'iii': 2, 'IV': 3,
  'V': 4, 'vi': 5, 'vii°': 6
};

const timeSignatureSteps = [
  8,   // 2/4
  12,  // 3/4
  16,  // 4/4
  20,  // 5/4
  12,  // 6/8
  14,  // 7/8
  18,  // 9/8
  24   // 12/8
];