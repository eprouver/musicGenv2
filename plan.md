# 🎵 Procedural Music Generator - React SPA Implementation Plan

## Overview
Convert the existing HTML/JS interface into a modern React Single Page Application (SPA) that implements the procedural music generation system defined in `spec.md`.

## 🎵 Play Button Architecture

**Each play button renders a different scope of the piece:**

1. **Full Piece Play** (top level): Renders entire piece (all movements + all drums) → full experience
2. **Movement Play** (movement item): Renders single movement (all sections, no drums) → isolate melodic content  
3. **Section Play** (in movement editor): Renders single section (all motifs with repeats + tintinnabuli) → test polyrhythms
4. **Drum Loop Play** (baseline): Renders drum loops only → test rhythm backbone
5. **Motif Play** (if implemented): Renders single motif (1 beat + tintinnabuli) → test small patterns

**Loop Behavior**: All play buttons toggle looping playback. Click once to start looping, click again to stop. Only one element can loop at a time (pressing a new button stops the previous loop).

**Key Concept**: This is a **JSON editor** that renders to audio. Each play button creates an AudioBuffer from the relevant scope of data and loops it continuously. Users can preview any level of the composition independently.

---

## 📁 Project Structure

### Recommended Setup
```
musicgen/
├── public/
│   └── index.html
├── src/
│   ├── components/           # React components
│   │   ├── PieceControls/    # Global controls (tempo, key, scale, time sig)
│   │   ├── DrumLoop/         # Drum loop editor & display
│   │   ├── Movement/         # Movement list item
│   │   ├── MovementEditor/    # Modal for creating/editing movements
│   │   ├── Section/          # Section within a movement
│   │   ├── Motif/            # Motif selector/editor
│   │   └── ExportPanel/      # Export/import functionality
│   ├── context/              # React Context
│   │   └── PieceContext.tsx  # Context for piece data and updates
│   ├── audio/                # Audio generation engine
│   │   ├── instruments.ts    # Instrument definitions
│   │   ├── keySystem.ts      # Key & scale utilities
│   │   ├── tintinnabuli.ts   # Tintinnabuli logic
│   │   ├── motifGenerator.ts # Motif generation
│   │   └── audioEngine.ts    # Web Audio API integration
│   ├── utils/                # Helper functions
│   ├── hooks/                # Custom React hooks
│   ├── types.ts              # TypeScript type definitions
│   ├── App.tsx               # Main app component
│   └── index.tsx             # Entry point
├── package.json
├── tsconfig.json
└── plan.md
```

---

## 🧩 Component Architecture

### Top-Level Components

#### 1. **App** (`App.tsx`)
- Root component
- Manages global state via Context
- Orchestrates main UI sections
- Manages playback/looping state (which element is currently looping)
- Handles play button toggle logic (start/stop loops)

#### 2. **PieceControls** (`components/PieceControls/`)
- **Uses**: `PieceContext` (for current tempo/key/scale/ts), `PieceUpdateContext` (for updates)
- Tempo slider with live value display
- Key selector (C, C#, D, etc.)
- Scale selector (major, minor, modes, etc.)
- Time signature selector
- Play button → renders FULL PIECE (all movements + drums)
- **Updates**: `updateTempo()`, `updateKey()`, `updateScale()`, `updateTimeSignature()`

#### 3. **DrumLoopBaseline** (`components/DrumLoop/`)
- **Uses**: `PieceContext` (for current drums), `PieceUpdateContext` (for updates)
- Drum type selector
- Dynamic checkbox grid (based on time signature)
- Add/remove drum tracks
- Play button → renders DRUM LOOPS ONLY
- **Updates**: `addDrumLoop()`, `removeDrumLoop()`, `toggleDrumStep()`

#### 4. **MovementsList** (`components/Movement/MovementsList.tsx`)
- **Uses**: `PieceContext` (for current movements), `PieceUpdateContext` (for updates)
- Renders list of movements
- Each movement: play button, degree selector, drum mutes
- Add Movement button
- Edit/delete buttons
- **Updates**: `addMovement()`, `deleteMovement()`

#### 5. **MovementItem** (`components/Movement/MovementItem.tsx`)
- **Uses**: `PieceContext` (for movement data), `PieceUpdateContext` (for updates)
- Individual movement in the list
- Movement selector dropdown
- Harmonic degree selector (I, ii, iii, IV, V, vi, vii°)
- Drum type checkboxes (mute for this movement)
- Play button → renders THIS MOVEMENT ONLY (all sections, no drums)
- Edit button → opens MovementEditor modal
- **Updates**: `updateMovementDegree()`, `toggleDrumMute()`

#### 6. **MovementEditor** (`components/Movement/MovementEditor.tsx`)
- **Uses**: `PieceContext` (for movement data), `PieceUpdateContext` (for updates)
- Modal component
- Name input field
- Sections list (Section components)
- Override drum loop option
- Play button → renders THIS MOVEMENT (with optional drums if overrides enabled)
- Save/Cancel buttons
- **Updates**: `updateMovementName()`, `addSection()`, `updateSection()`, `deleteSection()`

#### 7. **Section** (`components/Section/Section.tsx`)
- **Uses**: `PieceContext` (for section data), `PieceUpdateContext` (for updates)
- Polyrhythm selector (2, 3, 4, 5, 6)
- Melody controls: instrument, octave, motif selection
- Tintinnabuli controls: instrument, octave, tintinnabuli action selector
- Play button → renders THIS SECTION (all motifs with repeats)
- Delete button
- **Updates**: `updateSectionRc()`, `updateSectionMelody()`, `updateSectionTintinnabuli()`

#### 8. **Motif Editor Modal** (`components/Motif/MotifEditor.tsx`)
- **Uses**: `PieceContext`, `PieceUpdateContext`
- Modal for editing motif patterns
- Displays key offsets array (e.g., `[0, +2, +4, 0, +5]`)
- Edit offset values individually
- Save/Cancel buttons
- **Note**: New sections auto-generate random motifs when created (implement motif generator)

#### 9. **ExportPanel** (`components/ExportPanel/`)
- **Uses**: `PieceContext` (for full piece data)
- Textarea for JSON export
- New, Load, Copy buttons

---

## 🗂️ Data Structure & State Management

### State Management Choice
**Recommendation**: React Context (Simple & appropriate for this use case)

**Why Context fits this app:**
- Your workflow is: **edit JSON → play → listen** (not real-time interactions)
- You're just building up a data structure (piece JSON)
- When you press play, it renders the entire JSON to an audio buffer
- No need for granular subscriptions since editing happens in forms, not live updates
- Zero dependencies - one less thing to worry about
- Simpler mental model: it's a JSON editor that renders to audio

**Pattern: Dependency Injection via Context**
- `PieceContext` injects **data** for reading/display
- `PieceUpdateContext` injects **methods** for updating the data
- Every component uses both contexts to get what it needs
- Clean separation: data vs. operations

**What you DON'T need:**
- Fine-grained re-render optimization (users manually trigger changes)
- Complex state synchronization
- Middleware (persistence, etc.) unless you want it

**Simple Context Structure:**
```typescript
export const PieceContext = createContext<Piece>();
export const PieceUpdateContext = createContext<UpdateFunctions>();

// Provider pattern - all components use both contexts
<PieceUpdateContext.Provider value={updateFunctions}>
  <PieceContext.Provider value={pieceData}>
    {/* app */}
  </PieceContext.Provider>
</PieceUpdateContext.Provider>

// Every component imports both:
const piece = useContext(PieceContext);
const updatePiece = useContext(PieceUpdateContext);
```

### Key Clarifications (From User Input)

1. **Hierarchy**: Piece → **Movements** → Sections → Motifs
   - A **Movement** contains one or more instrument Sections
   - Each Section has a polyrhythm RC (2, 3, 4, 5, 6)
   - LCM of all RCs determines the loop length
   - Example: RC=2 + RC=5 → LCM=10 beats loop

2. **Motifs**: 
   - Auto-generated randomly when new section is created
   - Stored as key offsets array (e.g., `[0, +2, +4, 0, +5]`)
   - Duration control not in MVP (instruments have built-in ADSR)
   - Modal editor for manual editing

3. **Drum Mutes**:
   - Checkbox per movement = mutes that drum type for that movement only
   - Global drums still play for other movements

4. **Instrument Synthesis**:
   - Use implementations from `oldSynthesizer.js` (10+ instruments already coded)
   - Port to TypeScript/React

---

### Piece Data Structure (The JSON You're Building)

**This is essentially one big JSON object representing your piece:**

```typescript
interface Piece {
  // Global Controls
  tempo: number;          // 40-200
  key: number;            // 0-11 (C to B)
  scale: string;          // 'major', 'minor', etc.
  timeSignature: number;  // 0-7 index
  
  // Baseline Drum Loop (global backbone)
  drumLoops: DrumLoop[];
  
  // Movements (list of sections to play)
  movements: Movement[];
}

// Plus some UI-only state
interface UIState {
  activeEditorModal: string | null;
  currentlyPlaying: {
    type: 'fullPiece' | 'movement' | 'section' | 'drumLoop' | null;
    id: string | null;  // ID of the element playing
    audioSource: AudioBufferSourceNode | null;  // Current playing source for stop control
  };
  audioContext: AudioContext | null;
}

interface DrumLoop {
  id: string;
  type: 'kick' | 'snare' | 'hat' | 'tick';
  mask: boolean[];        // Checkbox states
  rotation: number;
  volume: number;
}

interface Movement {
  id: string;
  name: string;
  degree: number;         // 0-6 (I to vii°) - harmonic degree
  sections: Section[];    // Each section has its RC (2, 3, 4, 5, 6)
  drumMutes: { [key: string]: boolean }; // Which drum types to mute for this movement
  // When rendered, LCM of all section RCs determines loop length
}

interface Section {
  id: string;
  rc: number;            // Repetition cadence (2, 3, 4, 5, 6)
  melody: {
    instrument: string;
    octave: number;      // -3 to 3
    motifId: string;    // References a motif in this section's motifs array
  };
  tintinnabuli: {
    instrument: string;
    octave: number;      // -3 to 3
    action: string;      // T1, T2, T3, etc.
  };
  motifs: Motif[];      // Array of motifs (auto-generated when section created)
}

interface Motif {
  id: string;
  name: string;
  offsets: number[];     // Key offsets
  lengths?: number[];    // Optional note lengths
  velocities?: number[]; // Optional velocities
}
```

---

## 🎯 Implementation Phases

### Phase 1: Project Setup & Foundation
**Goal**: Set up React project with TypeScript and basic structure

1. Initialize React project with Vite (recommended for GitHub Pages)
   ```bash
   npm create vite@latest . -- --template react-ts
   npm install
   ```

2. **Configure Vite for GitHub Pages deployment** (build to root):
   - Update `vite.config.ts` to set base path and output directory:
   ```typescript
   import { defineConfig } from 'vite'
   import react from '@vitejs/plugin-react'

   export default defineConfig({
     plugins: [react()],
     base: '/musicgen/', // Replace 'musicgen' with your repo name
     build: {
       outDir: 'dist',
     },
   })
   ```
   - The build will output to `dist/` folder (which GitHub Pages serves from root)

3. **Configure GitHub Pages Deployment**:
   
   **Option A**: Deploy from branch (Simplest)
   - After pushing to GitHub, go to repository Settings → Pages
   - Source: Deploy from branch
   - Branch: `main` (or your default branch)
   - Folder: `/root` or `/` depending on your setup
   
   **Option B**: GitHub Actions (Recommended - automatic deployments)
   - Create `.github/workflows/deploy.yml`:
   ```yaml
   name: Deploy to GitHub Pages
   
   on:
     push:
       branches: [ main ]
   
   jobs:
     build-and-deploy:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v3
         - name: Setup Node
           uses: actions/setup-node@v3
           with:
             node-version: '18'
         - name: Install and Build
           run: |
             npm ci
             npm run build
         - name: Deploy
           uses: peaceiris/actions-gh-pages@v3
           with:
             github_token: ${{ secrets.GITHUB_TOKEN }}
             publish_dir: ./dist
   ```
   - Then configure Pages to deploy from `gh-pages` branch

4. Install dependencies:
   - `bootstrap` + `react-bootstrap` (UI framework)
   - `font-awesome` (icons)
   - `animate.css` (animations)
   - `typescript` (already included)
   
   **Note**: No state management library needed - using React Context (built-in)

5. Set up folder structure as outlined above

6. Create initial TypeScript types in `src/types.ts`

7. Set up React Context providers in `src/context/PieceContext.tsx`:
   - Include constants from `script.js` (notes, scales, tintinabuliRules, romanToDegree, timeSignatureSteps)
   - Create `PieceContext` for piece data (the JSON object)
   - Create `PieceUpdateContext` for update functions
   - Create Provider component with both contexts nested
   - Export provider and both contexts for components to import

8. Configure CSS/SCSS setup (keep existing Bootstrap, animate.css, font-awesome)

**Note**: Keep `index.html`, `script.js`, `style.css` in root for reference during conversion.

**Note**: 
- Remember to update the `base` path in `vite.config.ts` to match your GitHub repository name!
- Build script in `package.json` should be: `"build": "tsc && vite build"`
- The built files will be in the `dist/` folder

---

### Phase 2: Static UI Conversion
**Goal**: Convert HTML to React components without functionality

**Reference**: `script.js` contains the constant arrays for dropdowns:
- `notes` - Key selector (C, C#, D, etc.)
- `scales` - Scale definitions
- `tintinabuliRules` - Tintinnabuli actions
- `romanToDegree` - Roman numeral mappings
- `timeSignatureSteps` - Steps per time signature

**Note**: These constants are now in `src/context/PieceContext.tsx`

1. **PieceControls Component**
   - Convert controls from HTML
   - Import constants from PieceContext
   - Use constants for dropdown options
   - Wire up state management
   - Add event handlers (empty stubs)

2. **DrumLoopBaseline Component**
   - Render drum selector
   - Render dynamic checkbox grid
   - Add state for checkboxes
   - Implement add/remove drum logic

3. **MovementsList Component**
   - Render list of movements
   - Implement add movement button
   - Movement cards with empty edit/delete

4. **MovementItem Component**
   - Movement selector
   - Degree selector (Roman numerals)
   - Drum mute checkboxes
   - Edit button

5. **ExportPanel Component**
   - Textarea for export data
   - New, Load, Copy buttons (basic layout)

6. **MovementEditor Modal**
   - Name input
   - Sections list
   - Drum override section
   - Basic modal layout

7. **Section Component**
   - Polyrhythm selector
   - Melody controls (instrument, octave, motif radio)
   - Tintinnabuli controls (instrument, octave, action selector)
   - Add motif button placeholder

---

### Phase 3: State Management Integration
**Goal**: Wire up components to React Context

1. Implement Context with update functions:
   - `updateTempo`, `updateKey`, `updateScale`, `updateTimeSignature`
   - `addDrumLoop`, `removeDrumLoop`, `updateDrumMask`
   - `addMovement`, `updateMovement`, `deleteMovement`
   - `addSection`, `updateSection`, `deleteSection`
   - `setActiveEditor`

2. Create `PieceContext.tsx` with:
   - `PieceContext` for the piece data
   - `PieceUpdateContext` for update functions
   - Provider component to wrap the app

3. Wire up PieceControls to Context
4. Wire up DrumLoopBaseline to Context
5. Wire up MovementsList to Context
6. Implement modal state (open/close)
7. Wire up ExportPanel to generate/load JSON

---

### Phase 4: Core Logic Implementation
**Goal**: Implement music generation logic from spec

1. **Audio Utilities** (`src/audio/`)
   - `keySystem.ts`: Key and scale utilities
     - `degreeToPitch(degree, octave)` → frequency/MIDI
     - Scale definitions (from existing script.js)
     - Chord/triad helpers for tintinnabuli
   
   - `instruments.ts`: Instrument definitions
     - Sine, square, triangle, etc.
     - FM synthesis
     - Additive synthesis for bells
   
   - `tintinnabuli.ts`: Tintinnabuli logic
     - T1, T2, T3, etc. implementations
     - Slide, repeat, mirror actions
   
   - `motifGenerator.ts`: Motif generation
     - `generateRandomMotif(rc, scale, keyOffsets)` → returns offset array
     - Auto-called when new section is created
     - Generate 2-3 random motifs per section by default
     - Density, register, probability controls (for future enhancements)
     - Based on motif generation patterns from oldSynthesizer.js
   
   - `audioEngine.ts`: Web Audio API
     - Port instrument synthesis from `oldSynthesizer.js` (piano, sine, square, sawtooth, triangle, organ, bass, bell, pluck, fm, etc.)
     - Port drum synthesis (kick, snare, hat, tick) from `oldSynthesizer.js`
     - Modular buffer rendering for different scopes
     - Render functions: `renderMotif()`, `renderSection()`, `renderMovement()`, `renderDrumLoop()`, `renderFullPiece()`
     - Buffer caching and invalidation
     - Playback controls with looping toggle behavior
     - Functions: `startLoop(audioBuffer)` and `stopLoop()` to manage AudioBufferSourceNode
     - Global FX chain (reverb via convolver from oldSynthesizer.js)
     - Drum phase continuity

2. **Rendering Architecture** (Modular Approach)
   - Each element can render independently
   - Build up from smallest → largest:
     - Motif → Section → Movement → Full Piece
   - Compose larger buffers from smaller ones
   - Each play button calls appropriate render function

3. **Movement Generation Algorithm** (from spec lines 80-96)
   - Select polyrhythms
   - Assign instruments
   - Choose global key
   - Generate motifs
   - Compute LCM
   - Apply motifs with repeats
   - Generate tintinnabuli sequences

3. **Playback Algorithm** (from spec lines 99-115)
   - Buffer rendering
   - Drum continuity
   - Section rendering
   - Silence windows
   - Post-FX application

---

### Phase 5: Audio Playback & Preview System
**Goal**: Implement modular audio generation with independent play buttons

**Important**: Each play button renders a different scope!

1. **Web Audio API Setup**
   - Initialize AudioContext
   - Buffer management for different scopes

2. **Play Button Scopes** (each button renders independently):
   - **Motif play button**: Render just this one motif with its tintinnabuli
   - **Section play button**: Render this section's motifs (all repeats) + tintinnabuli
   - **Movement play button**: Render just this movement (all sections) - no drums
   - **Baseline drum loop button**: Render just the drum loop(s)
   - **Full piece play button**: Render everything together (all movements + all drums)

3. **Render Functions**:
   ```typescript
   renderMotif(motif, instrument, key, tempo) → AudioBuffer
   renderSection(section, key, tempo, rcCount) → AudioBuffer
   renderMovement(movement, key, tempo) → AudioBuffer
   renderDrumLoop(loop, tempo, duration) → AudioBuffer
   renderFullPiece(piece) → AudioBuffer
   ```

4. **Playback Controls & Looping**:
   - Each play button toggles looping playback
   - Click to start looping, click again to stop
   - Uses `AudioBufferSourceNode` with `loop: true` for seamless looping
   - Store reference to current audio source for stop control
   - Only one can loop at a time (stop previous when starting new)
   - Visual feedback: play icon → pause icon when looping

5. **Buffer Management**:
   - Cache rendered buffers (don't re-render on every play)
   - Invalidate cache when piece data changes
   - Handle memory cleanup for large buffers
   - Support seamless looping by creating buffers that loop cleanly (no clicks/pops at loop points)

---

### Phase 6: Export/Import
**Goal**: Implement data persistence

1. JSON serialization of movement data
2. Export to clipboard functionality
3. Load from JSON
4. New/Reset functionality
5. Validation of loaded data

---

### Phase 7: Polish & Testing
**Goal**: Refine UI/UX and add edge cases

1. Error handling
2. Loading states
3. Responsive design
4. Accessibility improvements
5. Performance optimization
6. Animation enhancements
7. User testing & feedback

---

## 📋 Detailed Component Breakdown

### PieceControls Component
**Props**: None  
**Uses**: `PieceContext`, `PieceUpdateContext`  
**Reads From Context**: piece.tempo, piece.key, piece.scale, piece.timeSignature  
**Updates**: `updateTempo()`, `updateKey()`, `updateScale()`, `updateTimeSignature()`

**Elements**:
- Tempo range slider with output display
- Key select dropdown
- Scale select dropdown  
- Time signature select dropdown

---

### DrumLoopBaseline Component
**Props**: None  
**Uses**: `PieceContext`, `PieceUpdateContext`  
**Reads From Context**: piece.drumLoops, piece.timeSignature  
**Updates**: `addDrumLoop()`, `removeDrumLoop()`, `toggleDrumStep()`

**Features**:
- List of drum loop rows
- Each row: type select + checkbox grid + delete button
- Checkbox grid length based on `timeSignatureSteps[piece.timeSignature]`
- Add Drum button creates new loop
- Play button for preview

---

### MovementsList Component
**Props**: None  
**Uses**: `PieceContext`, `PieceUpdateContext`  
**Reads From Context**: piece.movements  
**Updates**: `addMovement()`, `deleteMovement()`

**Features**:
- Renders `MovementItem` for each movement
- Add Movement button
- Empty state message if no movements

---

### MovementItem Component
**Props**: `{ movement: Movement }`  
**Uses**: `PieceContext`, `PieceUpdateContext`  
**Reads From Context**: piece.movements (filtered by id), piece.drumLoops  
**Updates**: `updateMovementDegree()`, `toggleDrumMute()`, `deleteMovement()`

**Features**:
- Movement name display or selector
- Degree selector (I, ii, iii, IV, V, vi, vii°)
- Checkboxes for each drum type (mute toggle)
- Edit button → opens MovementEditor modal

---

### MovementEditor Component
**Props**: `{ isOpen: boolean, onClose: () => void, movementId: string | null }`  
**Uses**: `PieceContext`, `PieceUpdateContext`  
**Reads From Context**: piece.movements (filtered by id), piece.sections  
**Updates**: `updateMovementName()`, `addSection()`, `updateSection()`, `deleteSection()`

**Features**:
- Modal overlay
- Name input
- Sections list
- Drum override toggle
- Save/Cancel buttons
- Play button for preview

---

### Section Component
**Props**: `{ section: Section, movementId: string }`  
**Uses**: `PieceContext`, `PieceUpdateContext`  
**Reads From Context**: piece.sections (filtered by movementId)  
**Updates**: `updateSectionRc()`, `updateSectionMelody()`, `updateSectionTintinnabuli()`

**Features**:
- Polyrhythm dropdown
- Melody column: instrument, octave slider, motif radios
- Tintinnabuli column: instrument, octave slider, action select
- Play button for preview
- Delete button

---

### ExportPanel Component
**Props**: None  
**Uses**: `PieceContext` (read-only for export)  
**Reads From Context**: Full piece object  
**Actions**: `resetApp()`, `loadFromJSON()`, `copyToClipboard()`

**Features**:
- Textarea with JSON export (serialize piece)
- New button → clears/resets piece
- Load button → deserializes and updates piece
- Copy button → copies JSON to clipboard

---

## 🎨 Styling Strategy

1. Keep existing Bootstrap classes
2. Convert `.opacity-50` and other custom CSS to CSS modules or styled-components
3. Maintain existing visual design
4. Add animations where appropriate

---

## 🔧 Technical Considerations

### Audio Generation
- Use Web Audio API for synthesis
- Buffer-based rendering for precise timing
- Support for polyrhythmic timing via LCM
- Drum phase continuity across movements

### Performance
- Lazy load heavy components
- Memoize expensive calculations
- Debounce tempo changes
- Use useCallback/useMemo where appropriate

### Accessibility
- Keyboard navigation
- Screen reader support
- ARIA labels
- Focus management

---

## ✅ Success Criteria

- [ ] All HTML UI elements converted to React components
- [ ] State management working correctly
- [ ] Audio generation produces musically coherent output
- [ ] Polyrhythmic groupings work correctly
- [ ] Tintinnabuli harmony plays as specified
- [ ] Drum loops maintain phase continuity
- [ ] Export/import functionality works
- [ ] No console errors
- [ ] Responsive on multiple screen sizes
- [ ] Smooth animations
- [ ] Code is maintainable and well-documented

---

## 🚀 Next Steps

1. Review this plan
2. Confirm technology choices (Vite vs CRA, Zustand vs Redux)
3. Begin Phase 1: Project Setup
4. Work through phases sequentially
5. Test and iterate

---

## 📚 Key Files to Create

- `src/App.tsx` - Root component
- `src/types.ts` - TypeScript interfaces
- `src/context/PieceContext.tsx` - React Context for piece data, updates, and constants (notes, scales, etc.)
- `src/components/PieceControls/PieceControls.tsx`
- `src/components/DrumLoopBaseline/DrumLoopBaseline.tsx`
- `src/components/MovementsList/MovementsList.tsx`
- `src/components/MovementItem/MovementItem.tsx`
- `src/components/MovementEditor/MovementEditor.tsx`
- `src/components/Section/Section.tsx`
- `src/components/ExportPanel/ExportPanel.tsx`
- `src/audio/keySystem.ts`
- `src/audio/instruments.ts`
- `src/audio/tintinnabuli.ts`
- `src/audio/motifGenerator.ts`
- `src/audio/audioEngine.ts`

---

## 🎯 Ready to Start!

This plan provides a clear roadmap for implementing the Procedural Music Generator as a React SPA. Each phase builds on the previous one, ensuring a structured and manageable development process.

