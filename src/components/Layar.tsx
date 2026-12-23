import { useEffect, useRef, useState } from 'react';
import App from '../App';
import { FRAME, TEGAK, frameUrl, isPhone, layFrame, loadLayar } from '../utils/layar';
import { mintaHapusAkun } from '../utils/akun';
import { detectDeviceCapabilities } from '../utils/displayMode';

/** The game, or a sideways window with the game in it. */
export function Layar() {
  const [framed, setFramed] = useState(() => {
    if (FRAME.framed || loadLayar() !== 'bingkai' || mintaHapusAkun(window.location.search)) return false;
    const { width, height, hasTouch } = detectDeviceCapabilities();
    return isPhone(width, height, hasTouch);
  });
  const [lanjut, setLanjut] = useState(FRAME.lanjut);

  if (!framed) {
    return (
      <App
        lanjut={lanjut}
        onMendatar={(playing) => {
          setLanjut(playing);
          setFramed(true);
        }}
      />
    );
  }
  return (
    <Bingkai
      lanjut={lanjut}
      onTegak={(playing) => {
        setLanjut(playing);
        setFramed(false);
      }}
    />
  );
}

function Bingkai({ lanjut, onTegak }: { lanjut: boolean; onTegak: (playing: boolean) => void }) {
  const roomRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  // The address is fixed at the start: changing it would load the game again
  const [src] = useState(() => frameUrl(import.meta.env.BASE_URL, lanjut));
  const leave = useRef(onTegak);
  useEffect(() => {
    leave.current = onTegak;
  });

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== frameRef.current?.contentWindow) return;
      const data = e.data as { type?: unknown; lanjut?: unknown } | null;
      if (data?.type === TEGAK) leave.current(data.lanjut === true);
    };
    window.addEventListener('message', onMessage);
    const room = roomRef.current!;
    const measure = () => setSize({ w: room.clientWidth, h: room.clientHeight });
    const ro = new ResizeObserver(measure);
    ro.observe(room);
    measure();
    return () => {
      window.removeEventListener('message', onMessage);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="fixed bg-[#1C1411] overflow-hidden" ref={roomRef} style={{ top: 'env(safe-area-inset-top)', bottom: 'env(safe-area-inset-bottom)', left: 'env(safe-area-inset-left)', right: 'env(safe-area-inset-right)' }}>
      <iframe
        ref={frameRef}
        src={src}
        title="Koperasi Juara, posisi mendatar"
        allow="autoplay; fullscreen"
        className="absolute left-0 top-0 border-0"
        style={{ ...layFrame(size.w, size.h), transformOrigin: '0 0' }}
      />
    </div>
  );
}
