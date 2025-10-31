import React, { createContext, useState, ReactNode } from 'react';
import { Piece, DrumLoop, Movement, MovementInstance, UpdateFunctions } from '../types';

// Constants from script.js
export const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const scaleNames = [
  'Major',
  'Natural Minor',
  'Harmonic Minor',
  'Melodic Minor',
  'Pentatonic Major',
  'Pentatonic Minor',
  'Blues',
  'Whole Tone',
  'Diminished',
  'Augmented',
  'Double Harmonic',
  'Lydian',
  'Phrygian',
  'Locrian',
  'Chromatic'
];

export const scaleIntervals = [
  [0, 2, 4, 5, 7, 9, 11], // Major
  [0, 2, 3, 5, 7, 8, 10], // Natural Minor
  [0, 2, 3, 5, 7, 8, 11], // Harmonic Minor
  [0, 2, 3, 5, 7, 9, 11], // Melodic Minor
  [0, 2, 4, 7, 9], // Pentatonic Major
  [0, 3, 5, 7, 10], // Pentatonic Minor
  [0, 3, 5, 6, 7, 10], // Blues
  [0, 2, 4, 6, 8, 10], // Whole Tone
  [0, 2, 3, 5, 6, 8, 9, 11], // Diminished (Half-whole)
  [0, 3, 4, 7, 8, 11], // Augmented
  [0, 1, 4, 5, 7, 8, 11], // Double Harmonic
  [0, 2, 4, 6, 7, 9, 11], // Lydian
  [0, 1, 3, 5, 7, 8, 10], // Phrygian
  [0, 1, 3, 5, 6, 8, 10], // Locrian
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] // Chromatic
];

export const tintinabuliRules = [
  "none", // Mirror melody
  "T1", // Closest below melody
  "T2", // Closest above melody
  "T3", // Fixed interval below
  "T4", // Fixed interval above
  "T5", // Nearest chord tone
  "mirror", // Reflect melody around tonic
  "counter", // Contrary motion
];

export const instruments = [
  "piano",
  "sine",
  "square",
  "sawtooth",
  "triangle",
  "organ",
  "bass",
  "bell",
  "pluck",
  "fm"
];

export const romanToDegree = {
  'I': 0, 'ii': 1, 'iii': 2, 'IV': 3,
  'V': 4, 'vi': 5, 'vii°': 6
};

export const degreeNames = [
  'I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'
];

export const drumTypes = [
  { value: 'kick', label: 'Kick' },
  { value: 'snare', label: 'Snare' },
  { value: 'hat', label: 'Hat' },
  { value: 'tick', label: 'Tick' }
] as const;

export const measureOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const timeSignatureSteps = [
  8,   // 2/4
  12,  // 3/4
  16,  // 4/4
  20,  // 5/4
  12,  // 6/8
  14,  // 7/8
  18,  // 9/8
  24   // 12/8
];

export const timeSignatureNames = [
  '2/4',
  '3/4',
  '4/4',
  '5/4',
  '6/8',
  '7/8',
  '9/8',
  '12/8'
];

// Mapping for key display names
export const keyDisplayNames = [
  'C',
  'C♯ / D♭',
  'D',
  'D♯ / E♭',
  'E',
  'F',
  'F♯ / G♭',
  'G',
  'G♯ / A♭',
  'A',
  'A♯ / B♭',
  'B'
];

// Initial piece state
const getInitialPiece = (): Piece => ({
  tempo: 120,
  key: 0, // C
  scale: 0, // Major (index 0)
  timeSignature: 2, // 4/4 (index 2)
  drumLoops: [],
  movements: [],
  movementPlayOrder: []
});

// Generate unique ID
const generateId = () => `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Generate short ID for drum loops (5 characters)
const generateShortId = () => Math.random().toString(36).substr(2, 5);

// Contexts
export const PieceContext = createContext<Piece>(null!);
export const PieceUpdateContext = createContext<UpdateFunctions>(null!);

// Provider component
export const PieceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [piece, setPiece] = useState<Piece>(getInitialPiece());

  // Update functions
  const updateFunctions: UpdateFunctions = {
    // Piece controls
    updateTempo: (tempo: number) => {
      setPiece(prev => ({ ...prev, tempo }));
    },
    updateKey: (key: number) => {
      setPiece(prev => ({ ...prev, key }));
    },
    updateScale: (scale: number) => {
      setPiece(prev => ({ ...prev, scale }));
    },
    updateTimeSignature: (timeSig: number) => {
      const newSteps = timeSignatureSteps[timeSig];
      setPiece(prev => ({
        ...prev, 
        timeSignature: timeSig,
        drumLoops: prev.drumLoops.map(loop => ({
          ...loop,
          motif: new Array(newSteps).fill(0).map((_, i) => loop.motif[i] || 0) // Preserve existing checks up to new length
        }))
      }));
    },
    
    // Drum loops
    addDrumLoop: () => {
      const steps = timeSignatureSteps[piece.timeSignature];
      const newLoop: DrumLoop = {
        id: generateShortId(),
        type: 'kick',
        motif: new Array(steps).fill(0)
      };
      setPiece(prev => ({ ...prev, drumLoops: [...prev.drumLoops, newLoop] }));
    },
    removeDrumLoop: (id: string) => {
      setPiece(prev => ({ ...prev, drumLoops: prev.drumLoops.filter(loop => loop.id !== id) }));
    },
    updateDrumLoop: (id: string, updates: Partial<DrumLoop>) => {
      setPiece(prev => ({
        ...prev,
        drumLoops: prev.drumLoops.map(loop => 
          loop.id === id ? { ...loop, ...updates } : loop
        )
      }));
    },
    toggleDrumStep: (loopId: string, stepIndex: number) => {
      setPiece(prev => ({
        ...prev,
        drumLoops: prev.drumLoops.map(loop => 
          loop.id === loopId 
            ? { ...loop, motif: loop.motif.map((val, i) => i === stepIndex ? 1 - val : val) }
            : loop
        )
      }));
    },
    
    // Movements
    addMovement: (movementData?: Partial<Movement>) => {
      const movementNumber = piece.movements.length + 1;
      const newMovement: Movement = {
        id: generateId(),
        name: movementData?.name || `Movement ${movementNumber}`,
        sections: movementData?.sections ?? [],
        measures: movementData?.measures ?? 2, // Default: 2 measures
        useDefaultDrums: movementData?.useDefaultDrums ?? true,
        customDrumLoops: movementData?.customDrumLoops ?? []
      };
      setPiece(prev => {
        // Create an instance for the play order
        const instance: MovementInstance = {
          templateId: newMovement.id,
          degree: 0,
          measures: newMovement.measures, // Copy measures from template
          drumMutes: {}
        };
        return { 
          ...prev, 
          movements: [...prev.movements, newMovement],
          movementPlayOrder: [...prev.movementPlayOrder, instance]
        };
      });
    },
    deleteMovement: (id: string) => {
      setPiece(prev => ({ 
        ...prev, 
        movements: prev.movements.filter(m => m.id !== id),
        // Remove instances from play order that reference this template
        movementPlayOrder: prev.movementPlayOrder.filter(inst => inst.templateId !== id)
      }));
    },
    duplicateMovement: (sourceId: string) => {
      const source = piece.movements.find(m => m.id === sourceId);
      if (source) {
        const newMovement: Movement = {
          ...source,
          id: generateId(),
          name: `${source.name} (Copy)`
        };
        setPiece(prev => ({ ...prev, movements: [...prev.movements, newMovement] }));
      }
    },
    updateMovement: (id: string, updates: Partial<Movement>) => {
      setPiece(prev => ({
        ...prev,
        movements: prev.movements.map(m => m.id === id ? { ...m, ...updates } : m)
      }));
    },
    toggleDrumMute: (_movementId: string, _drumId: string) => {
      // This is deprecated - drum mutes should only be on MovementInstance
      console.warn('toggleDrumMute called on movement template - this should not be used');
    },
    
    // Movement drum loops
    addMovementDrumLoop: (movementId: string) => {
      const steps = timeSignatureSteps[piece.timeSignature];
      const newLoop: DrumLoop = {
        id: generateShortId(),
        type: 'kick',
        motif: new Array(steps).fill(0)
      };
      setPiece(prev => ({
        ...prev,
        movements: prev.movements.map(m =>
          m.id === movementId
            ? { ...m, customDrumLoops: [...m.customDrumLoops, newLoop] }
            : m
        )
      }));
    },
    updateMovementDrumLoop: (movementId: string, loopId: string, updates: Partial<DrumLoop>) => {
      setPiece(prev => ({
        ...prev,
        movements: prev.movements.map(m =>
          m.id === movementId
            ? {
                ...m,
                customDrumLoops: m.customDrumLoops.map(loop =>
                  loop.id === loopId ? { ...loop, ...updates } : loop
                )
              }
            : m
        )
      }));
    },
    toggleMovementDrumStep: (movementId: string, loopId: string, stepIndex: number) => {
      setPiece(prev => ({
        ...prev,
        movements: prev.movements.map(m =>
          m.id === movementId
            ? {
                ...m,
                customDrumLoops: m.customDrumLoops.map(loop =>
                  loop.id === loopId
                    ? { ...loop, motif: loop.motif.map((val, i) => i === stepIndex ? 1 - val : val) }
                    : loop
                )
              }
            : m
        )
      }));
    },
    removeMovementDrumLoop: (movementId: string, loopId: string) => {
      setPiece(prev => ({
        ...prev,
        movements: prev.movements.map(m =>
          m.id === movementId
            ? { ...m, customDrumLoops: m.customDrumLoops.filter(loop => loop.id !== loopId) }
            : m
        )
      }));
    },
    setMovementUseDefaultDrums: (movementId: string, useDefault: boolean) => {
      setPiece(prev => ({
        ...prev,
        movements: prev.movements.map(m =>
          m.id === movementId ? { ...m, useDefaultDrums: useDefault } : m
        )
      }));
    },
    
    // Movement Play Order
    addToPlayOrder: (movementId: string) => {
      const template = piece.movements.find(m => m.id === movementId);
      const instance: MovementInstance = {
        templateId: movementId,
        degree: 0, // Default to I
        measures: template?.measures ?? 2, // Copy measures from template
        drumMutes: {}
      };
      setPiece(prev => ({
        ...prev,
        movementPlayOrder: [...prev.movementPlayOrder, instance]
      }));
    },
    removeFromPlayOrder: (index: number) => {
      setPiece(prev => ({ 
        ...prev, 
        movementPlayOrder: prev.movementPlayOrder.filter((_, i) => i !== index) 
      }));
    },
    updatePlayOrderInstance: (index: number, templateId: string) => {
      setPiece(prev => {
        const updated = [...prev.movementPlayOrder];
        updated[index] = { ...updated[index], templateId };
        return { ...prev, movementPlayOrder: updated };
      });
    },
    updatePlayOrderDegree: (index: number, degree: number) => {
      setPiece(prev => {
        const updated = [...prev.movementPlayOrder];
        updated[index] = { ...updated[index], degree };
        return { ...prev, movementPlayOrder: updated };
      });
    },
    updatePlayOrderMeasures: (index: number, measures: number) => {
      setPiece(prev => {
        const updated = [...prev.movementPlayOrder];
        updated[index] = { ...updated[index], measures };
        return { ...prev, movementPlayOrder: updated };
      });
    },
    togglePlayOrderDrumMute: (index: number, drumId: string) => {
      setPiece(prev => {
        const updated = [...prev.movementPlayOrder];
        const current = updated[index].drumMutes[drumId] || false;
        updated[index] = { 
          ...updated[index], 
          drumMutes: { ...updated[index].drumMutes, [drumId]: !current }
        };
        return { ...prev, movementPlayOrder: updated };
      });
    },
    replacePlayOrderInstance: (index: number, movementId: string) => {
      setPiece(prev => {
        const updated = [...prev.movementPlayOrder];
        const currentInstance = updated[index];
        const template = prev.movements.find(m => m.id === movementId);
        updated[index] = {
          templateId: movementId,
          degree: currentInstance.degree,
          measures: template?.measures ?? 2, // Get measures from template
          drumMutes: {} // Reset drum mutes for the new movement
        };
        return { ...prev, movementPlayOrder: updated };
      });
    },
    
    // Sections (placeholder for now - will implement later)
    addSection: (movementId: string) => {
      // TODO: Implement section creation
      console.log('addSection placeholder', movementId);
    },
    updateSection: (movementId: string, sectionId: string, updates: Partial<Movement>) => {
      // TODO: Implement section update
      console.log('updateSection placeholder', movementId, sectionId, updates);
    },
    deleteSection: (movementId: string, sectionId: string) => {
      // TODO: Implement section deletion
      console.log('deleteSection placeholder', movementId, sectionId);
    },
    
    // Reset piece to initial state
    resetPiece: () => {
      setPiece(getInitialPiece());
    }
  };

  return (
    <PieceUpdateContext.Provider value={updateFunctions}>
      <PieceContext.Provider value={piece}>
        {children}
      </PieceContext.Provider>
    </PieceUpdateContext.Provider>
  );
};

