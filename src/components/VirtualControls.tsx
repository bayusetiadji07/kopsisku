import { useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import { InteractableInfo, ResolvedDevice } from '../types/game';

interface VirtualControlsProps {
  visible: boolean;
  nearest: InteractableInfo | null;
  displayDevice: ResolvedDevice;
  isCompactHeight: boolean;
  onJoystickMove: (vx: number, vy: number) => void;
  onActionPress: () => void;
}

export function VirtualControls({
  visible,
  nearest,
  displayDevice,
  isCompactHeight,
  onJoystickMove,
  onActionPress,
}: VirtualControlsProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  const isIfp = displayDevice === 'ifp';
  const isTablet = displayDevice === 'tablet';

  const maxRadius = isIfp
    ? 50
    : isTablet
    ? 44
    : isCompactHeight
    ? 32
    : 38;

  const baseSizeClass = isIfp
    ? 'w-36 h-36'
    : isTablet
    ? 'w-32 h-32'
    : isCompactHeight
    ? 'w-24 h-24'
    : 'w-28 h-28';

  const knobSizeClass = isIfp
    ? 'w-16 h-16'
    : isTablet
    ? 'w-14 h-14'
    : isCompactHeight
    ? 'w-10 h-10'
    : 'w-12 h-12';

  const actionBtnClass = isIfp
    ? 'min-w-[136px] min-h-[82px] px-5 py-3.5 text-base'
    : isTablet
    ? 'min-w-[108px] min-h-[72px] px-4 py-3 text-sm'
    : isCompactHeight
    ? 'min-w-[84px] min-h-[56px] px-3.5 py-2 text-xs'
    : 'min-w-[92px] min-h-[64px] px-4 py-3 text-xs';

  const updateStick = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 2 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 2 ? Math.sin(angle) * clamped : 0;

    setKnobOffset({ x: ox, y: oy });
    onJoystickMove(ox / maxRadius, oy / maxRadius);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 safe-pb safe-px flex items-end justify-between">
      {/* Left Thumb: Virtual Joystick */}
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.stopPropagation();
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={resetStick}
        className={`pointer-events-auto touch-none-game relative ${baseSizeClass} rounded-full bg-[#2C1E18]/45 border-2 border-[#FFFBF2]/75 backdrop-blur-[2px] flex items-center justify-center`}
        aria-label="Joystick Gerak"
      >
        <div
          className={`${knobSizeClass} rounded-full bg-[#FFFBF2] border-2 border-[#3E2723] shadow-md transition-transform duration-75`}
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right Thumb: Contextual Action Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onActionPress();
        }}
        disabled={!nearest}
        className={`pointer-events-auto touch-none-game ${actionBtnClass} rounded-2xl border-2 font-display font-bold flex flex-col items-center justify-center gap-1 shadow-md transition-all ${
          nearest
            ? 'bg-[#D97706] border-[#FFFBF2] text-white active:scale-95 cursor-pointer'
            : 'bg-[#2C1E18]/45 border-[#FFFBF2]/40 text-[#FFFBF2]/60 cursor-default'
        }`}
      >
        <Hand className={isIfp ? 'w-6 h-6' : 'w-5 h-5'} />
        <span className="whitespace-nowrap">
          {nearest ? nearest.actionLabel : 'Aksi'}
        </span>
      </button>
    </div>
  );
}
