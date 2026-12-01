// "Width [20] Height [20] [Resize]" in the board editor. Boards can be 5 x 5 up to 50 x 50.

import { useEffect, useState } from "react";
import { MAX_SIZE, MIN_SIZE } from "./editMap";

interface SizeControlsProps {
  width: number;
  height: number;
  onResize: (width: number, height: number) => void;
}

export function SizeControls({ width, height, onResize }: SizeControlsProps) {
  const [w, setW] = useState(width);
  const [h, setH] = useState(height);
  useEffect(() => {
    setW(width);
    setH(height);
  }, [width, height]); // when another board is loaded

  const clamp = (n: number) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, Math.round(n) || MIN_SIZE));

  return (
    <div className="row">
      <label>
        Width <input type="number" min={MIN_SIZE} max={MAX_SIZE} value={w} onChange={(e) => setW(Number(e.target.value))} />
      </label>
      <label>
        Height <input type="number" min={MIN_SIZE} max={MAX_SIZE} value={h} onChange={(e) => setH(Number(e.target.value))} />
      </label>
      <button className="quiet" onClick={() => onResize(clamp(w), clamp(h))} disabled={w === width && h === height}>
        Resize
      </button>
    </div>
  );
}
