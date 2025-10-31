# 🎵 Procedural Music Generator — MVP Specification

## Overview
This system procedurally generates looping, musically coherent soundtracks using **polyrhythmic groupings**, **tintinnabuli harmony**, and **shared drum cadences**.  
Each “movement” is a self-contained unit rendered into an audio buffer and playable in-game.

---

## 🔹 Core Entities

### Buffer
- Web Audio render target for the movement.
- Length = **LCM** of all section polyrhythms × one beat duration + optional tail.
- Holds rendered wave data and global post-FX.

### Instrument
- Produces a single sound occurrence.
- Interface: `trigger(time, pitch, velocity, duration)` and optional `release(time)`.
- Examples: sine note, bell note, kick drum, snare.

### Key
- Describes tonal center for a movement or note.
- `{ tonic, scale, accidentals, transpose }`
- Helper: `degreeToPitch(degree, octave)` → frequency or MIDI note.
- Provides triads for tintinnabuli harmony.

### Motif
- Array of **key offsets** (`0` = rest) representing one beat of a section’s polyrhythm.
- Optional per-note length and velocity arrays.
- Example: `[0, +2, +4, 0, +5]`.

### Tintinnabuli
- Parallel collection of harmony rules corresponding to a motif or section.
- Actions: `"T+"`, `"T-"`, `"slide"`, `"repeat"`, etc.
- For RC=5, five actions spanning the section’s full polyrhythm.

### DrumLoop
- Boolean rhythm mask defining one percussion instrument’s timing.
- `{ steps: 4|8|16, mask: boolean[], rotation: float, instrumentId }`
- Repeats to fill the buffer; phase continuity maintained between movements.

### Section
- Represents one melodic + harmonic pairing (plus optional drum layer).
- `{ rc, instrumentId, motifs[], motifOrder[], tintinnabuli[], keyOffset, tKeyOffset }`
- Schedules motif events at its pulse rate; motifs may span multiple beats.

### Movement
- One complete render cycle.
- `{ sections[], drumLoops[], meta:{lcm,seed,tags}, postFx:{reverb,delay,noise,silences[]} }`
- Defines structure, dynamics, and effects for playback.

---

## 🔹 Methods

### Generate Motif
- Create an array of key offsets for one beat of a section’s polyrhythm.
- Use register, density, and probability to shape rhythmic contour.

### Express Motif
- Choose a motif for the melody section and convert offsets → absolute pitches via `Key`.
- Allow note length variation; notes can span multiple triggers.

### Generate Tintinnabuli
- Build a sequence of harmony actions with length = section’s RC.
- Example: RC=5 → `["T-","T-","T+","T-","slide"]`.

### Create Drum Loop
- Choose a step count and randomize or select a preset mask.
- Store rotation for phase offsets between layers.

### Move to Buffer
- Walk motifs and drum patterns, converting events into sample-accurate writes or Web Audio node starts.

### Add Post Effect to Buffer
- Apply global FX chain (reverb, delay, gentle compression, optional noise bed).

---

## 🔹 Generate Movement — Algorithm

1. **Select polyrhythms** (e.g., 2 & 5).
2. **Assign instruments**: each RC gets a melody instrument and a tintinnabuli partner.
3. **Choose global key** (both melodies share the same key and scale).
4. **Assign tintinnabuli key offsets** (1–2 octaves below melody).
5. **Generate N motifs** per melody (start with 2).
6. **Compute LCM** of all RCs → total cycle length.
7. **Apply motifs**:
   - RC=2 section: repeats motifs 5× in an LCM=10 cycle.
   - RC=5 section: repeats motifs 2×.
   - Motifs may span triggers (legato phrasing).
8. **Generate tintinnabuli sequences** per section (length = RC).
9. **Generate drum loops** or reuse existing ones.
10. **Set drum repeat policy** (how many times each loop repeats per LCM).
11. **Save movement** to JSON for later replay.

### Drum Loop Pacing
- Each movement defines a **measures** parameter (default: 2).
- The drum loop repeats according to the time signature:
  - 4/4 time signature = 16 steps = 4 beats per loop
  - Default: 2 measures × 4 beats = 8 beats total
  - Movement duration = measures × beats per measure × (60 / tempo) seconds
- The LCM of section RCs is divided across the measures based on tempo.
- Example: Movement with RC 2 & 5 (LCM=10), 4 measures, 120 BPM:
  - Total duration: 4 measures × 4 beats × 0.5s = 8 seconds
  - Drum loop plays 8 beats (2 full repetitions of the 4-beat pattern)
  - Motifs from RC 2 and RC 5 sections interlock within this 8-second window

---

## 🔹 Play Movement — Algorithm

12. **Inputs**: key, tempo, silence %, drum phase state.
13. **Total buffer length** = LCM × beatDuration + tail.
14. **Drum continuity**: maintain per-loop phase accumulator; no buffer overlap copying.
15. **Render sections**:
    - Convert motif offsets → pitches via Key.
    - Schedule into buffer with velocities & durations.
    - Apply optional silence windows (1–2 bar mutes per section).
16. **Render drums**:
    - For each loop, divide buffer length by RC → interval.
    - Repeat mask; respect silence% if desired.
17. **Append one-off FX** (arpeggios, swells, impacts).
18. **Apply global post-FX**.
19. **Determine next-key pool** from harmonic graph (stay, dominant, subdominant, etc.).
20. **Adjust** next movement parameters: key, tempo, rest%.

---

## 🔹 Grouping Logic

Each **grouping** = one melody instrument + one tintinnabuli + one drum track.  
Parameters:

| Property | Description |
|-----------|-------------|
| `rc` | Repetition cadence (2, 3, 4, 5…) |
| `melody` | Motif list and playback order |
| `tintinnabuli` | Harmony actions spanning RC |
| `drums` | Local accent or global backbone |
| `mutePlan` | Random silence windows |
| `volume` | Per-group gain scaling |

### Interaction Rules
- Cycle length = **LCM** of all active RCs.
- Motifs may span beats; groupings interlock as polyrhythms.
- Tintinnabuli repeats most of the time; slides during cadences.
- Melody/harmony occasionally mute (≈15–25 % chance every 8–16 bars).
- Global drums maintain phase through all movements.

---

## 🔹 Default Policies (Recommended)

| Aspect | Default |
|---------|----------|
| **Key** | One shared key per movement |
| **T-Voice** | Mostly `T-`; `T+` on bright links |
| **Tintinnabuli behavior** | 70–80 % repeat, 20–30 % slide |
| **Silence windows** | 1–2 bars mute every 8–16 bars |
| **Drum policy** | Hybrid: global backbone + per-group accents |
| **Transition length** | 2 bars for 4th/3rd links, 1 bar for 2nd |
| **Global FX** | Light reverb, optional delay |
| **Voice registers** | Melody mid/high, T-voice lower, no crossing |

---

## 🔹 Example Movement

```json
{
  "key": "C Major",
  "tempo": 96,
  "sections": [
    {
      "id": "G2",
      "rc": 2,
      "melody": { "motifs": ["A","B"], "order": "AB" },
      "tintinnabuli": { "mode": "T-", "behavior": "slide" },
      "drums": { "policy": "accent", "sound": "tom" }
    },
    {
      "id": "G5",
      "rc": 5,
      "melody": { "motifs": ["A","B"], "order": "AB" },
      "tintinnabuli": { "mode": "T+", "behavior": "repeat" },
      "drums": { "policy": "accent", "sound": "clap" }
    }
  ],
  "drumsGlobal": {
    "enabled": true,
    "kit": { "kick": true, "snare": true, "hats": true },
    "pattern": "straight-16ths"
  }
}
