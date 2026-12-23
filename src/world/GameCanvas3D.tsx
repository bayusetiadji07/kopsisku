import { RefObject, useEffect, useRef, useState } from 'react';
import { Eye } from 'lucide-react';
import { InteractableInfo, InteractableType } from '../types/game';
import { NpcSpawn } from './mapData';
import { World3D } from './render/World3D';
import { WorldBridge, WorldCallbacks, WorldSim } from './simulation';

interface GameCanvas3DProps {
  bridgeState: WorldBridge;
  /** Filled in once the world runs, for the maps to read. */
  simRef: RefObject<WorldSim | null>;
  joystickVector: { x: number; y: number };
  actionTriggerCount: number;
  onNearestChange: (info: InteractableInfo | null) => void;
  onInteract: (id: InteractableType, who?: NpcSpawn) => void;
  onPlayerMove: (x: number, y: number, effort: number) => void;
  onDeliveryAnimPlayed: () => void;
  onCustomerWalkout: () => void;
  onGerakSeen: (seq: number) => void;
}

export default function GameCanvas3D({
  bridgeState,
  simRef,
  joystickVector,
  actionTriggerCount,
  ...callbacks
}: GameCanvas3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World3D | null>(null);
  const [failed, setFailed] = useState(false);
  const callbacksRef = useRef<WorldCallbacks>(callbacks);

  useEffect(() => {
    callbacksRef.current = callbacks;
  });

  useEffect(() => {
    if (!hostRef.current) return;
    let world: World3D;
    try {
      world = new World3D(hostRef.current, bridgeState, {
        onNearestChange: (info) => callbacksRef.current.onNearestChange(info),
        onInteract: (id, who) => callbacksRef.current.onInteract(id, who),
        onPlayerMove: (x, y, effort) => callbacksRef.current.onPlayerMove(x, y, effort),
        onDeliveryAnimPlayed: () => callbacksRef.current.onDeliveryAnimPlayed(),
        onCustomerWalkout: () => callbacksRef.current.onCustomerWalkout(),
        onGerakSeen: (seq) => callbacksRef.current.onGerakSeen?.(seq),
      });
    } catch (err) {
      console.error('WebGL could not start:', err);
      setFailed(true);
      return;
    }
    worldRef.current = world;
    simRef.current = world.sim;
    if (import.meta.env.DEV) Object.assign(window, { __koperasi3d: world });
    return () => {
      world.dispose();
      worldRef.current = null;
      simRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    worldRef.current?.sync(bridgeState);
  }, [bridgeState]);

  useEffect(() => {
    worldRef.current?.setJoystick(joystickVector.x, joystickVector.y);
  }, [joystickVector]);

  useEffect(() => {
    if (actionTriggerCount > 0) worldRef.current?.pressAction();
  }, [actionTriggerCount]);

  if (failed) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#1C1411] p-6">
        <p className="max-w-md rounded-xl border-2 border-amber-400 bg-[#FFFBF2] p-5 text-center text-sm font-semibold text-[#3E2723]">
          Dunia 3D tidak bisa dijalankan di perangkat ini karena WebGL tidak
          aktif. Coba nyalakan akselerasi grafis di pengaturan browser, atau buka
          permainan lewat Chrome atau Edge versi terbaru. Kemajuanmu tetap aman.
        </p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#BFE3F2]">
      <div
        ref={hostRef}
        className="absolute inset-0"
        role="img"
        aria-label="Dunia 3D Koperasi Juara"
      />
      {!bridgeState.paused && (
        <button
          type="button"
          onClick={() => worldRef.current?.toggleView()}
          title="Ganti sudut pandang (V)"
          aria-label="Ganti sudut pandang kamera"
          className="absolute left-3 top-1/2 [@media(max-height:480px)]:top-auto [@media(max-height:480px)]:bottom-4 [@media(max-height:480px)]:left-32 z-20 min-w-[44px] min-h-[44px] rounded-xl border-2 border-[#FFFBF2]/80 bg-[#2C1E18]/70 text-[#FFFBF2] flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
        >
          <Eye className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
