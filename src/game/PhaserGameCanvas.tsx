import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { SceneBridgeState, SceneCallbacks, SchoolScene } from './SchoolScene';
import { InteractableInfo, InteractableType } from '../types/game';

interface PhaserGameCanvasProps {
  bridgeState: SceneBridgeState;
  joystickVector: { x: number; y: number };
  actionTriggerCount: number;
  onNearestChange: (info: InteractableInfo | null) => void;
  onInteract: (id: InteractableType) => void;
  onPlayerMove: (x: number, y: number) => void;
  onDeliveryAnimPlayed: () => void;
  onCustomerWalkout: () => void;
}

export function PhaserGameCanvas({
  bridgeState,
  joystickVector,
  actionTriggerCount,
  onNearestChange,
  onInteract,
  onPlayerMove,
  onDeliveryAnimPlayed,
  onCustomerWalkout,
}: PhaserGameCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<SchoolScene | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  const callbacksRef = useRef<SceneCallbacks>({
    onNearestChange,
    onInteract,
    onPlayerMove,
    onDeliveryAnimPlayed,
    onCustomerWalkout,
  });

  useEffect(() => {
    callbacksRef.current = {
      onNearestChange,
      onInteract,
      onPlayerMove,
      onDeliveryAnimPlayed,
      onCustomerWalkout,
    };
  }, [
    onNearestChange,
    onInteract,
    onPlayerMove,
    onDeliveryAnimPlayed,
    onCustomerWalkout,
  ]);

  // Mount Phaser once
  useEffect(() => {
    if (!containerRef.current || gameRef.current) return;

    const scene = new SchoolScene();
    sceneRef.current = scene;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: containerRef.current.clientWidth || 800,
      height: containerRef.current.clientHeight || 600,
      backgroundColor: '#1C1411',
      pixelArt: true,
      antialias: false,
      roundPixels: true,
      fps: {
        target: 60,
        min: 30,
        smoothStep: true,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;
    game.scene.add('SchoolScene', scene, true, {
      bridge: bridgeState,
      callbacks: {
        onNearestChange: (info: InteractableInfo | null) =>
          callbacksRef.current.onNearestChange(info),
        onInteract: (id: InteractableType) => callbacksRef.current.onInteract(id),
        onPlayerMove: (x: number, y: number) =>
          callbacksRef.current.onPlayerMove?.(x, y),
        onDeliveryAnimPlayed: () =>
          callbacksRef.current.onDeliveryAnimPlayed?.(),
        onCustomerWalkout: () => callbacksRef.current.onCustomerWalkout?.(),
      },
    });

    return () => {
      game.destroy(true);
      gameRef.current = null;
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync React -> Phaser state
  useEffect(() => {
    if (sceneRef.current && sceneRef.current.sys?.isActive()) {
      sceneRef.current.syncBridgeState(bridgeState);
    }
  }, [bridgeState]);

  // Sync Joystick
  useEffect(() => {
    if (sceneRef.current && sceneRef.current.sys?.isActive()) {
      sceneRef.current.setJoystickVector(joystickVector.x, joystickVector.y);
    }
  }, [joystickVector]);

  // Trigger mobile "Aksi" button
  useEffect(() => {
    if (actionTriggerCount > 0 && sceneRef.current && sceneRef.current.sys?.isActive()) {
      sceneRef.current.triggerNearestInteract();
    }
  }, [actionTriggerCount]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full overflow-hidden bg-[#1C1411]"
      aria-label="Dunia Game Koperasi Juara"
    />
  );
}
