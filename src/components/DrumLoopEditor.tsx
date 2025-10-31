import React from 'react';
import { DrumLoop } from '../types';
import { timeSignatureSteps, drumTypes } from '../context/PieceContext';

interface DrumLoopEditorProps {
  drumLoops: DrumLoop[];
  timeSignature: number;
  onUpdate: (id: string, updates: Partial<DrumLoop>) => void;
  onToggleStep: (loopId: string, stepIndex: number) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
}

export const DrumLoopEditor: React.FC<DrumLoopEditorProps> = ({
  drumLoops,
  timeSignature,
  onUpdate,
  onToggleStep,
  onRemove,
  onAdd
}) => {
  return (
    <>
      {drumLoops.map(drumLoop => (
        <div key={drumLoop.id} className="row animate__animated animate__fadeInLeft">
          <div className="col-2">
            <label>{drumLoop.type} ({drumLoop.id})</label>
            <select 
              className="form-select"
              value={drumLoop.type}
              onChange={(e) => onUpdate(drumLoop.id, { type: e.target.value as any })}
            >
              {drumTypes.map(dt => (
                <option key={dt.value} value={dt.value}>{dt.label}</option>
              ))}
            </select>
          </div>
          <div className="col">
            <div className="row">
              {drumLoop.motif.map((checked, i) => (
                <div key={i} className="col">
                  <input 
                    className="form-check-input" 
                    type="checkbox" 
                    checked={checked === 1}
                    onChange={() => onToggleStep(drumLoop.id, i)}
                  />
                </div>
              ))}
            </div>
          </div>
          <div className="col-auto">
            <button 
              className="btn btn-danger"
              onClick={() => onRemove(drumLoop.id)}
            >
              ×
            </button>
          </div>
        </div>
      ))}

      <div className="row">
        <div className="col">
          <button 
            className="btn btn-success mt-4"
            onClick={onAdd}
          >
            <i className="fa-solid fa-plus"></i> Add Drum
          </button>
        </div>
      </div>
    </>
  );
};

