import { useContext, useState, useRef, useEffect } from 'react';
import { PieceContext, PieceUpdateContext, scaleNames, timeSignatureNames, keyDisplayNames, degreeNames, measureOptions } from './context/PieceContext';
import { MovementEditor } from './components/MovementEditor';
import { DrumLoopEditor } from './components/DrumLoopEditor';
import { AudioEngine, AudioInstrument } from './audio/AudioEngine';
import './App.css';

function App() {
  const piece = useContext(PieceContext);
  const update = useContext(PieceUpdateContext);
  const [showModal, setShowModal] = useState(false);
  const [editingMovementId, setEditingMovementId] = useState<string | null>(null);
  const [editingPlayOrderIndex, setEditingPlayOrderIndex] = useState<number | null>(null);
  
  const audioEngineRef = useRef(new AudioEngine());
  const [isPlayingDrums, setIsPlayingDrums] = useState(false);

  // Stop playback when drum loops are removed or changed
  useEffect(() => {
    if (isPlayingDrums) {
      if (piece.drumLoops.length === 0) {
        audioEngineRef.current.stop();
        setIsPlayingDrums(false);
      }
    }
  }, [piece.drumLoops.length, isPlayingDrums]);

  // Cleanup: stop playback on unmount
  useEffect(() => {
    return () => {
      audioEngineRef.current.stop();
    };
  }, []);

  const handlePlayDrumLoop = async () => {
    if (isPlayingDrums) {
      audioEngineRef.current.stop();
      setIsPlayingDrums(false);
    } else {
      // Convert drum loops to audio instructions
      const instruments: AudioInstrument[] = piece.drumLoops.map(drum => ({
        motif: drum.motif,
        instrumentType: drum.type
      }));

      // Default to 2 measures for drum loop preview
      const playbackData = {
        tempo: piece.tempo,
        timeSignature: piece.timeSignature,
        measures: 2,
        instruments
      };

      await audioEngineRef.current.play(playbackData);
      setIsPlayingDrums(true);
    }
  };

  return (
    <div className="container-fluid animate__animated animate__fadeInDown">
      {/* Header */}
      <h1>
        Piece 
        <button className="btn btn-primary float-end">
          <i className="fa-solid fa-play"></i>
        </button>
      </h1>

      {/* Controls Row */}
      <div className="row">
        <div className="col">
          <label><i className="fa-solid fa-heart"></i> Tempo</label>
          <input 
            type="range" 
            className="form-range" 
            min="40" 
            max="200" 
            value={piece.tempo}
            onChange={(e) => update.updateTempo(parseInt(e.target.value))}
          />
          <output>{piece.tempo}</output>
        </div>

        <div className="col-auto">
          <label><b>♯</b> Key</label>
          <select 
            id="keySelect" 
            className="form-select"
            value={piece.key}
            onChange={(e) => update.updateKey(parseInt(e.target.value))}
          >
            {keyDisplayNames.map((name, index) => (
              <option key={index} value={index}>{name}</option>
            ))}
          </select>
        </div>

        <div className="col-auto">
          <label><i className="fa-solid fa-music"></i> Scale</label>
          <select 
            id="scaleSelect" 
            className="form-select"
            value={piece.scale}
            onChange={(e) => update.updateScale(parseInt(e.target.value))}
          >
            {scaleNames.map((name, index) => (
              <option key={index} value={index}>{name}</option>
            ))}
          </select>
        </div>

        <div className="col-auto">
          <label><i className="fa-solid fa-clock"></i> Time Signature</label>
          <select 
            id="timeSignatureSelect" 
            className="form-select"
            value={piece.timeSignature}
            onChange={(e) => update.updateTimeSignature(parseInt(e.target.value))}
          >
            {timeSignatureNames.map((name, index) => (
              <option key={index} value={index}>{name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Baseline Drum Loop Section */}
      <h2 className="mt-4">
        <i className="fa-solid fa-drum"></i> Baseline Drum Loop 
        <button 
          className="btn btn-primary float-end"
          onClick={handlePlayDrumLoop}
        >
          <i className={`fa-solid fa-${isPlayingDrums ? 'stop' : 'play'}`}></i>
        </button>
      </h2>
      
      <DrumLoopEditor
        drumLoops={piece.drumLoops}
        timeSignature={piece.timeSignature}
        onUpdate={update.updateDrumLoop}
        onToggleStep={update.toggleDrumStep}
        onRemove={update.removeDrumLoop}
        onAdd={update.addDrumLoop}
      />

      {/* Movements Section */}
      <h2 className="mt-4"><i className="fa-solid fa-headphones"></i> Movements Play Order</h2>
      <div className="row">
        {piece.movementPlayOrder.map((instance, index) => {
          const template = piece.movements.find(m => m.id === instance.templateId);
          const useDefaultDrums = template?.useDefaultDrums ?? true;
          
          return (
            <div key={`${instance.templateId}-${index}`} className="col-auto">
              <div className="animate__animated animate__zoomIn">
                <label>Movement</label>
                <select 
                  className="form-select"
                  value={instance.templateId}
                  onChange={(e) => update.updatePlayOrderInstance(index, e.target.value)}
                >
                  {piece.movements.map(m => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
                <label>Degree</label>
                <select 
                  className="form-select"
                  value={instance.degree}
                  onChange={(e) => update.updatePlayOrderDegree(index, parseInt(e.target.value))}
                >
                  {degreeNames.map((name, deg) => (
                    <option key={deg} value={deg}>{name}</option>
                  ))}
                </select>
                <label>Measures</label>
                <select 
                  className="form-select"
                  value={instance.measures}
                  onChange={(e) => update.updatePlayOrderMeasures(index, parseInt(e.target.value))}
                >
                  {measureOptions.map(num => (
                    <option key={num} value={num}>{num}</option>
                  ))}
                </select>

                {/* Drum mute checkboxes - only show if using default drums */}
                
                {useDefaultDrums ? (
                  piece.drumLoops.map(drum => (
                    <div key={drum.id} className="d-flex justify-content-between mt-2">
                      <label>{drum.type} ({drum.id})</label> 
                      <input 
                        className="form-check-input w-25" 
                        type="checkbox" 
                        checked={!instance.drumMutes[drum.id]}
                        onChange={() => update.togglePlayOrderDrumMute(index, drum.id)}
                      />
                    </div>
                  ))
                ) : (
                  <div className="alert alert-info mt-2">
                    (custom drums)
                  </div>
                )}
               

                <div className="mt-3">
                  <button 
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setEditingMovementId(template?.id || null);
                      setEditingPlayOrderIndex(index);
                      setShowModal(true);
                    }}
                  >
                    <i className="fa-solid fa-pen"></i> Edit
                  </button>
                  <button 
                    className="btn btn-danger btn-sm ms-2"
                    onClick={() => update.removeFromPlayOrder(index)}
                  >
                    <i className="fa-solid fa-trash"></i> Remove
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="row">
        <div className="col-auto">
          <button 
            className="btn btn-success mt-4"
            onClick={() => setShowModal(true)}
          >
            <i className="fa-solid fa-plus"></i> Create Movement
          </button>
        </div>
        {piece.movements.length > 0 && (
          <>
            <div className="col-auto">
              <div className="input-group mt-4">
                <select 
                  className="form-select" 
                  id="existingMovementSelect"
                >
                  {piece.movements.map(movement => (
                    <option key={movement.id} value={movement.id}>
                      {movement.name}
                    </option>
                  ))}
                </select>
                <button 
                  className="btn btn-info"
                  onClick={() => {
                    const select = document.getElementById('existingMovementSelect') as HTMLSelectElement;
                    if (select) {
                      update.addToPlayOrder(select.value);
                    }
                  }}
                >
                  <i className="fa-solid fa-plus"></i> Add to Play Order
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Export Data Section */}
      <div className="row mt-4">
        <h2><i className="fa-solid fa-download"></i> Export Data</h2>
        <div className="col">
          <textarea 
            rows={36} 
            className="form-control" 
            placeholder="export piece data to save in code"
            readOnly
            value={JSON.stringify({
              ...piece,
              movements: piece.movements.filter(m => 
                piece.movementPlayOrder.some(inst => inst.templateId === m.id)
              )
            }, null, 2)}
          />
        </div>
        <div className="col-auto">
          <div className="animate__animated animate__fadeInRight">
            <button className="btn btn-danger w-100" onClick={update.resetPiece}>
              <i className="fa-solid fa-arrows-rotate"></i> New
            </button><br/>
            <button className="btn btn-warning mt-2 w-100">
              <i className="fa-solid fa-upload"></i> Load
            </button><br/>
            <button className="btn btn-success mt-2 w-100">
              <i className="fa-solid fa-copy"></i> Copy
            </button>
          </div>
        </div>
      </div>

      {/* Movement Editor Modal */}
      <MovementEditor 
        isOpen={showModal} 
        onClose={() => {
          setShowModal(false);
          setEditingMovementId(null);
          setEditingPlayOrderIndex(null);
        }}
        editingMovementId={editingMovementId}
        editingPlayOrderIndex={editingPlayOrderIndex}
      />
    </div>
  );
}

export default App;

