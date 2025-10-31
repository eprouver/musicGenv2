// Piece Data Structure
export interface Piece {
  tempo: number;          // 40-200
  key: number;            // 0-11 (C to B)
  scale: number;          // 0-12 (index of scale type)
  timeSignature: number;  // 0-7 index
  drumLoops: DrumLoop[];   // Baseline drum loops
  movements: Movement[];   // List of movement templates
  movementPlayOrder: MovementInstance[]; // Order of movement instances in the piece
}

export interface DrumLoop {
  id: string;
  type: 'kick' | 'snare' | 'hat' | 'tick';
  motif: number[];        // Rhythmic pattern - 0 = rest, 1+ = hit (same as instrument motifs)
}

export interface Movement {
  id: string;
  name: string;
  sections: Section[];    // Each section has its RC (2, 3, 4, 5, 6)
  measures: number;       // How many measures long this movement is (default: 2)
  useDefaultDrums: boolean; // If false, uses customDrumLoops instead
  customDrumLoops: DrumLoop[]; // Custom drum loops if useDefaultDrums is false
  // When rendered, LCM of all section RCs determines loop length
}

export interface MovementInstance {
  templateId: string;    // References a Movement in the movements array
  degree: number;         // 0-6 (I to vii°) - specific degree for this instance
  measures: number;       // Override measures for this instance (can differ from template)
  drumMutes: { [key: string]: boolean }; // Specific drum mutes for this instance
}

export interface Section {
  id: string;
  rc: number;            // Repetition cadence (2, 3, 4, 5, 6)
  melody: {
    instrument: number;  // Index into instruments array (0-9)
    octave: number;      // -3 to 3
    motifs: Motif[];    // Array of motifs for melody
  };
  tintinnabuli: {
    instrument: number; // Index into instruments array (0-9)
    octave: number;      // -3 to 3
    motifs: Motif[];    // Array of motifs for tintinnabuli (generated based on action)
  };
}

export interface Motif {
  id: string;
  name: string;
  offsets: number[];     // Key offsets (e.g., [0, +2, +4, 0, +5])
  lengths?: number[];    // Optional note lengths (future)
  velocities?: number[]; // Optional velocities (future)
}

// Update functions type
export interface UpdateFunctions {
  // Piece controls
  updateTempo: (tempo: number) => void;
  updateKey: (key: number) => void;
  updateScale: (scale: number) => void;
  updateTimeSignature: (timeSig: number) => void;
  
  // Drum loops
  addDrumLoop: () => void;
  removeDrumLoop: (id: string) => void;
  updateDrumLoop: (id: string, updates: Partial<DrumLoop>) => void;
  toggleDrumStep: (loopId: string, stepIndex: number) => void;
  
  // Movements
  addMovement: (movementData?: Partial<Movement>) => void;
  duplicateMovement: (sourceId: string) => void;
  deleteMovement: (id: string) => void;
  updateMovement: (id: string, updates: Partial<Movement>) => void;
  toggleDrumMute: (movementId: string, drumId: string) => void;
  
  // Movement drum loops
  addMovementDrumLoop: (movementId: string) => void;
  updateMovementDrumLoop: (movementId: string, loopId: string, updates: Partial<DrumLoop>) => void;
  toggleMovementDrumStep: (movementId: string, loopId: string, stepIndex: number) => void;
  removeMovementDrumLoop: (movementId: string, loopId: string) => void;
  setMovementUseDefaultDrums: (movementId: string, useDefault: boolean) => void;
  
  // Movement Play Order
  addToPlayOrder: (movementId: string) => void;
  removeFromPlayOrder: (index: number) => void;
  updatePlayOrderInstance: (index: number, templateId: string) => void;
  updatePlayOrderDegree: (index: number, degree: number) => void;
  updatePlayOrderMeasures: (index: number, measures: number) => void;
  togglePlayOrderDrumMute: (index: number, drumId: string) => void;
  replacePlayOrderInstance: (index: number, movementId: string) => void;
  
  // Sections (future)
  addSection: (movementId: string) => void;
  updateSection: (movementId: string, sectionId: string, updates: Partial<Section>) => void;
  deleteSection: (movementId: string, sectionId: string) => void;
  
  // Utility functions
  resetPiece: () => void;
}

// UI state (separate from piece data)
export interface UIState {
  activeEditorModal: string | null;
  currentlyPlaying: {
    type: 'fullPiece' | 'movement' | 'section' | 'drumLoop' | null;
    id: string | null;
    audioSource: AudioBufferSourceNode | null;
  };
  audioContext: AudioContext | null;
}

