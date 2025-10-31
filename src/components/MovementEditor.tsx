import { useContext, useState, useEffect } from 'react';
import { PieceContext, PieceUpdateContext, instruments, measureOptions, tintinabuliRules } from '../context/PieceContext';
import { Section, DrumLoop } from '../types';
import { DrumLoopEditor } from './DrumLoopEditor';

interface MovementEditorProps {
  isOpen: boolean;
  onClose: () => void;
  editingMovementId?: string | null;
  editingPlayOrderIndex?: number | null;
}

export const MovementEditor: React.FC<MovementEditorProps> = ({ isOpen, onClose, editingMovementId, editingPlayOrderIndex }) => {
  const piece = useContext(PieceContext);
  const update = useContext(PieceUpdateContext);
  const [name, setName] = useState('');
  const [sections, setSections] = useState<Section[]>([]);
  const [measures, setMeasures] = useState(2);
  const [useDefaultDrums, setUseDefaultDrums] = useState(true);
  const [customDrumLoops, setCustomDrumLoops] = useState<DrumLoop[]>([]);

  // Load or reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      if (editingMovementId) {
        // Editing mode - load the movement data
        const movement = piece.movements.find(m => m.id === editingMovementId);
        if (movement) {
          setName(movement.name);
          setSections(movement.sections);
          setMeasures(movement.measures);
          setUseDefaultDrums(movement.useDefaultDrums);
          setCustomDrumLoops(movement.customDrumLoops);
        }
      } else {
        // Create mode - reset to defaults
        setName('');
        setSections([]);
        setMeasures(2);
        setUseDefaultDrums(true);
        setCustomDrumLoops([]);
      }
    }
  }, [isOpen, editingMovementId, piece.movements]);

  if (!isOpen) return null;

  const generateId = () => `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const generateShortId = () => Math.random().toString(36).substr(2, 5);

  const handleAddSection = () => {
    const newSection: Section = {
      id: generateId(),
      rc: 2,
      melody: {
        instrument: 0, // piano (first instrument)
        octave: 0,
        motifs: []
      },
      tintinnabuli: {
        instrument: 0, // piano (first instrument)
        octave: -1,
        motifs: []
      }
    };
    setSections([...sections, newSection]);
  };

  const handleAddToPiece = () => {
    if (editingMovementId && editingPlayOrderIndex !== null && editingPlayOrderIndex !== undefined) {
      // We're editing a play order instance - create a new movement and replace the instance
      const originalMovement = piece.movements.find(m => m.id === editingMovementId);
      if (originalMovement) {
        // Determine version number
        const baseName = originalMovement.name.replace(/ v\d+$/, ''); // Remove existing version
        const versionedMovements = piece.movements.filter(m => 
          m.name.startsWith(baseName) && m.name.includes(' v')
        );
        const nextVersion = versionedMovements.length + 2; // v2, v3, etc.
        const finalName = `${baseName} v${nextVersion}`;
        
        // Create a new movement with the edited data (deep copy all data from original)
        const movementData = { 
          name: finalName,
          sections: structuredClone(sections), // Deep copy sections array
          measures,
          useDefaultDrums,
          customDrumLoops: structuredClone(customDrumLoops) // Deep copy drum loops array
        };
        
        // Add the new movement
        update.addMovement(movementData);
        
        // Replace the play order instance with the new movement
        setTimeout(() => {
          const latestMovement = piece.movements[piece.movements.length - 1];
          if (latestMovement) {
            update.replacePlayOrderInstance(editingPlayOrderIndex, latestMovement.id);
            // Remove the duplicate instance that was auto-added at the end
            const playOrderLength = piece.movementPlayOrder.length;
            if (playOrderLength > 0) {
              update.removeFromPlayOrder(playOrderLength - 1);
            }
          }
        }, 100);
      }
    } else {
      // Normal behavior - create a new movement
      const movementData = { 
        name: name || undefined,
        sections,
        measures,
        useDefaultDrums,
        customDrumLoops
      };
      update.addMovement(movementData);
    }
    
    setName('');
    setSections([]);
    onClose();
  };

  const handleAddDrumLoop = () => {
    const steps = [8, 12, 16, 20, 12, 14, 18, 24][piece.timeSignature];
    const newLoop: DrumLoop = {
      id: generateShortId(),
      type: 'kick',
      motif: new Array(steps).fill(0)
    };
    setCustomDrumLoops([...customDrumLoops, newLoop]);
  };

  const handleUpdateDrumLoop = (loopId: string, updates: Partial<DrumLoop>) => {
    setCustomDrumLoops(customDrumLoops.map(loop =>
      loop.id === loopId ? { ...loop, ...updates } : loop
    ));
  };

  const handleToggleDrumStep = (loopId: string, stepIndex: number) => {
    setCustomDrumLoops(customDrumLoops.map(loop =>
      loop.id === loopId
        ? { ...loop, motif: loop.motif.map((val, i) => i === stepIndex ? 1 - val : val) }
        : loop
    ));
  };

  const handleRemoveDrumLoop = (loopId: string) => {
    setCustomDrumLoops(customDrumLoops.filter(loop => loop.id !== loopId));
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      zIndex: 1000,
      overflowY: 'auto'
    }}>
      <div className="container-fluid animate__animated animate__fadeInDown" style={{ maxWidth: '1200px', margin: '20px auto' }}>
        <div style={{ backgroundColor: 'white', padding: '20px', borderRadius: '8px' }}>
          <h2>
            <b>🎼</b> {editingMovementId ? 'Edit Movement' : 'Movement Editor'}
            <button 
              className="btn btn-danger float-end ms-2"
              onClick={onClose}
            >
              <i className="fa-solid fa-x"></i> 
            </button>
          </h2>
          
          {/* Name Input */}
          <div className="row mb-2">
            <div className="col">
            <label>Name</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Movement Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="col-auto">
              <label>Measures</label>
              <select
                className="form-select"
                value={measures}
                onChange={(e) => setMeasures(parseInt(e.target.value))}
              >
                {measureOptions.map(num => (
                  <option key={num} value={num}>{num}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Sections */}
          <div className="container-fluid mt-4">
            <h2><i className="fa-solid fa-guitar"></i> Sections</h2>
            <div className="row g-1">
              {sections.map((section, idx) => (
                <div key={section.id} className="col-auto">
                  <div className="animate__animated animate__zoomIn">
                    <button className="btn btn-primary btn-sm float-end">
                      <i className="fa-solid fa-play"></i>
                    </button>
                    <label>Polyrhythm</label>
                    <select 
                      className="form-select" 
                      value={section.rc}
                      onChange={(e) => {
                        const updated = sections.map((s, i) => 
                          i === idx ? { ...s, rc: parseInt(e.target.value) } : s
                        );
                        setSections(updated);
                      }}
                    >
                      <option value="2">2</option>
                      <option value="3">3</option>
                      <option value="4">4</option>
                      <option value="5">5</option>
                      <option value="6">6</option>
                    </select>
                    <div className="row g-1 mt-2">
                      <div className="col">
                        <label>Melody</label>
                        <select 
                          className="form-select"
                          value={section.melody.instrument}
                          onChange={(e) => {
                            const updated = sections.map((s, i) => 
                              i === idx ? { ...s, melody: { ...s.melody, instrument: parseInt(e.target.value) } } : s
                            );
                            setSections(updated);
                          }}
                        >
                          {instruments.map((inst, instIdx) => (
                            <option key={instIdx} value={instIdx}>{inst}</option>
                          ))}
                        </select>
                        <label>Octave</label><br/>
                        <input 
                          type="range" 
                          className="form-range w-100" 
                          min="-3" 
                          max="3" 
                          value={section.melody.octave}
                          onChange={(e) => {
                            const updated = sections.map((s, i) => 
                              i === idx ? { ...s, melody: { ...s.melody, octave: parseInt(e.target.value) } } : s
                            );
                            setSections(updated);
                          }}
                        />
                        <label>Motifs</label>
                        <div className="form-check">
                          <input 
                            className="form-check-input" 
                            type="radio" 
                            name={`motifSection-${section.id}`}
                            checked={section.melody.motifs.length === 0}
                            onChange={() => {
                              const updated = sections.map((s, i) => 
                                i === idx ? { ...s, melody: { ...s.melody, motifs: [] } } : s
                              );
                              setSections(updated);
                            }}
                          />
                          <label className="form-check-label">Muted</label>
                        </div>
                            {/* This is where generated motifs will go */}
                        <button className="btn btn-secondary btn-sm mt-2">
                          <i className="fa-solid fa-plus"></i> Add Motif
                        </button>
                      </div>
                      <div className="col">
                        <label>TinTin</label>
                        <select 
                          className="form-select"
                          value={section.tintinnabuli.instrument}
                          onChange={(e) => {
                            const updated = sections.map((s, i) => 
                              i === idx ? { ...s, tintinnabuli: { ...s.tintinnabuli, instrument: parseInt(e.target.value) } } : s
                            );
                            setSections(updated);
                          }}
                        >
                          {instruments.map((inst, instIdx) => (
                            <option key={instIdx} value={instIdx}>{inst}</option>
                          ))}
                        </select>
                        <label>Octave</label><br/>
                        <input 
                          type="range" 
                          className="form-range w-100" 
                          min="-3" 
                          max="3" 
                          value={section.tintinnabuli.octave}
                          onChange={(e) => {
                            const updated = sections.map((s, i) => 
                              i === idx ? { ...s, tintinnabuli: { ...s.tintinnabuli, octave: parseInt(e.target.value) } } : s
                            );
                            setSections(updated);
                          }}
                        />
                        <label>Action</label>
                        <select 
                          className="form-select"
                          value={section.tintinnabuli.motifs[0]?.name || 'none'}
                          onChange={(e) => {
                            const updated = sections.map((s, i) => 
                              i === idx ? { 
                                ...s, 
                                tintinnabuli: { 
                                  ...s.tintinnabuli, 
                                  motifs: e.target.value === 'none' 
                                    ? [] 
                                    : [{ id: generateId(), name: e.target.value, offsets: [0, 1, 2, 0, 1] }] 
                                } 
                              } : s
                            );
                            setSections(updated);
                          }}
                        >
                          {tintinabuliRules.map(rule => (
                            <option key={rule} value={rule}>{rule}</option>
                          ))}
                        </select>
                        <button className="btn btn-secondary btn-sm mt-2">
                          <i className="fa-solid fa-plus"></i> Add Motif
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="row">
              <div className="col-auto">
                <button 
                  className="btn btn-success mt-4"
                  onClick={handleAddSection}
                >
                  <i className="fa-solid fa-plus"></i> Add Section
                </button>
              </div>
            </div>
          </div>

          {/* Drum Loop - Use Default checkbox */}
          <div className="container-fluid mt-4">
            <button className="btn btn-primary float-end ms-2">
              <i className="fa-solid fa-play"></i>
            </button>
            <span className="form-check form-switch float-end">
              <label>Use Default</label>
              <input 
                className="form-check-input" 
                type="checkbox" 
                role="switch"
                checked={useDefaultDrums}
                onChange={(e) => setUseDefaultDrums(e.target.checked)}
              />
            </span>

            <h2><i className="fa-solid fa-drum"></i> Drum Loop</h2>
            {useDefaultDrums ? (
            <div className="opacity-50">
                <p className="text-muted">Using baseline drum loops from the piece</p>
            </div>
            ) : (
              <DrumLoopEditor
                drumLoops={customDrumLoops}
                timeSignature={piece.timeSignature}
                onUpdate={handleUpdateDrumLoop}
                onToggleStep={handleToggleDrumStep}
                onRemove={handleRemoveDrumLoop}
                onAdd={handleAddDrumLoop}
              />
            )}
          </div>

          {/* Bottom buttons */}
          <div className="row mt-4">
            <div className="col">
              <button 
                className="btn btn-success w-100"
                onClick={handleAddToPiece}
              >
                <i className="fa-solid fa-plus"></i> {editingMovementId ? 'Save Changes & Create New Version' : 'Add to Piece'}
              </button>
            </div>
            <div className="col-auto">
              <button 
                className="btn btn-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};



