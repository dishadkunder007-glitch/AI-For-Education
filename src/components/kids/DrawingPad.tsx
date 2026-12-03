import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Palette, Trash2, Sparkles } from 'lucide-react';

const COLORS = ['#EF4444', '#F59E0B', '#10B981', '#3B82F6', '#8B5CF6', '#EC4899', '#1E293B'];

export const DrawingPad: React.FC<{ onStarEarn?: () => void }> = ({ onStarEarn }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [color, setColor] = useState('#3B82F6');
  const [brushSize, setBrushSize] = useState(8);
  const [stickerMessage, setStickerMessage] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  const getCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = color;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    setDrawing(true);
  };

  const moveDraw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDraw = () => setDrawing(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setStickerMessage('');
  };

  const stampHappyStar = () => {
    setStickerMessage('Awesome drawing! +5 Stars earned! ⭐');
    onStarEarn?.();
  };

  return (
    <div className="bg-white rounded-3xl border-4 border-pink-300 p-5 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="w-10 h-10 rounded-2xl bg-pink-100 text-pink-600 flex items-center justify-center">
            <Palette className="w-5 h-5" />
          </span>
          <div>
            <h3 className="font-playful text-xl font-bold text-slate-900">Magic Doodle Pad</h3>
            <p className="text-xs text-slate-500">Pick a colour and draw with your mouse or finger!</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full border-2 transition cursor-pointer ${
                color === c ? 'scale-125 border-slate-900' : 'border-white shadow'
              }`}
              style={{ backgroundColor: c }}
              aria-label={`Color ${c}`}
            />
          ))}
          <button
            type="button"
            onClick={() => setColor('#FFFFFF')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            title="Eraser"
          >
            <Eraser className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={clearCanvas}
            className="p-2 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 cursor-pointer"
            title="Clear"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        width={720}
        height={280}
        onMouseDown={startDraw}
        onMouseMove={moveDraw}
        onMouseUp={stopDraw}
        onMouseLeave={stopDraw}
        onTouchStart={startDraw}
        onTouchMove={moveDraw}
        onTouchEnd={stopDraw}
        className="w-full h-56 sm:h-64 rounded-2xl border-2 border-dashed border-pink-300 bg-white cursor-crosshair touch-none"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span>Brush Size:</span>
          {[4, 8, 14].map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setBrushSize(sz)}
              className={`px-3 py-1 rounded-full cursor-pointer ${
                brushSize === sz ? 'bg-pink-500 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              {sz === 4 ? 'Thin' : sz === 8 ? 'Medium' : 'Thick'}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {stickerMessage && <span className="text-xs font-bold text-emerald-600">{stickerMessage}</span>}
          <button
            type="button"
            onClick={stampHappyStar}
            className="px-4 py-2 rounded-2xl bg-gradient-to-r from-pink-500 to-amber-500 text-white font-playful font-bold text-sm inline-flex items-center gap-1.5 shadow cursor-pointer"
          >
            <Sparkles className="w-4 h-4" /> Finish Artwork!
          </button>
        </div>
      </div>
    </div>
  );
};
