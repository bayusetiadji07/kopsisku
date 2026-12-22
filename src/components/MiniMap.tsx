import { RefObject, useEffect, useRef } from 'react';
import { MapId, ResolvedDevice } from '../types/game';
import { PLACES, Place, drawMap, mapSize } from '../world/mapView';
import type { WorldSim } from '../world/simulation';
import { Modal } from './Modal';

export type SimRef = RefObject<WorldSim | null>;

/** Ten frames a second is plenty for a map and leaves the GPU to the world. */
function useMapDrawing(simRef: SimRef, span?: number) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const paint = () => {
      const canvas = ref.current;
      const sim = simRef.current;
      const g = canvas?.getContext('2d');
      if (!canvas || !sim || !g || !canvas.clientWidth) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
      }
      g.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawMap(g, sim, w, h, performance.now(), span);
    };
    paint();
    const timer = window.setInterval(paint, 100);
    return () => window.clearInterval(timer);
  }, [simRef, span]);
  return ref;
}

export function MiniMap({ simRef, size, onOpen }: { simRef: SimRef; size: number; onOpen: () => void }) {
  const ref = useMapDrawing(simRef, size < 120 ? 19 : 25);
  return (
    <button
      type="button"
      onClick={onOpen}
      title="Buka peta (M)"
      aria-label="Buka peta"
      className="block rounded-xl overflow-hidden border-[3px] border-[#3E2723] shadow-md cursor-pointer bg-[#8FBF6B]"
      style={{ width: size, height: size }}
    >
      <canvas ref={ref} className="block w-full h-full" />
    </button>
  );
}

interface MapModalProps {
  simRef: SimRef;
  mapId: MapId;
  guideId: string | null;
  displayDevice: ResolvedDevice;
  onPick: (place: Place) => void;
  onClose: () => void;
}

export function MapModal({ simRef, mapId, guideId, displayDevice, onPick, onClose }: MapModalProps) {
  const ref = useMapDrawing(simRef);
  const { cols, rows, title } = mapSize(mapId);
  return (
    <Modal id="peta" title="Peta" subtitle={`${title}. Ketuk nama tempat, lalu ikuti panah kuning.`} displayDevice={displayDevice} wide onClose={onClose}>
      <div className="relative mx-auto rounded-xl overflow-hidden border-2 border-[#3E2723]" style={{ aspectRatio: `${cols} / ${rows}`, width: `min(100%, max(26rem, calc((92dvh - 9.5rem) * ${cols / rows})))` }}>
        <canvas ref={ref} className="absolute inset-0 w-full h-full" />
        {PLACES[mapId].map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p)}
            aria-pressed={guideId === p.id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 min-h-[32px] px-1.5 sm:px-2.5 rounded-lg border text-[11px] sm:text-sm font-bold whitespace-nowrap cursor-pointer ${
              guideId === p.id ? 'bg-[#D97706] border-[#3E2723] text-white' : 'bg-[#FFFBF2]/92 border-[#3E2723]/60 hover:bg-[#FEF3C7]'
            }`}
            style={{ left: `${(p.x / cols) * 100}%`, top: `${(p.y / rows) * 100}%` }}
          >
            {p.label}
          </button>
        ))}
      </div>
    </Modal>
  );
}
