import React, { useEffect, useRef } from 'react';
import type { EquippedLoadout } from '@shared/types';
import { drawFullPaperDollToCanvas } from '../../game/entities/PaperDoll';

interface HeroPortraitAvatarProps {
  loadout: EquippedLoadout;
  size?: number;
}

/**
 * CraftPix-inspired live pixel-art Hero Portrait Avatar.
 * Renders the player's actual 10-layer PaperDoll (hair, skin, eyes, hat, krama, shirt & dyes)
 * zoomed crisply onto head & shoulders inside the circular gold-ringed HUD frame.
 */
export const HeroPortraitAvatar: React.FC<HeroPortraitAvatarProps> = ({ loadout, size = 48 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const full = document.createElement('canvas');
    full.width = 64;
    full.height = 64;
    const fullCtx = full.getContext('2d');
    if (!fullCtx) return;
    drawFullPaperDollToCanvas(fullCtx, loadout, 'idle', 'down', 0);

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Crop tightly around head, hat & krama shoulders (centered at x=32 in 64x64 frame)
    ctx.drawImage(full, 12, 4, 40, 40, 0, 0, canvas.width, canvas.height);
  }, [
    loadout.skinTone,
    loadout.skinColor,
    loadout.hairStyle,
    loadout.hairColor,
    loadout.eyeStyle,
    loadout.eyeColor,
    loadout.eyebrowStyle,
    loadout.faceStyle,
    loadout.hat,
    loadout.hair,
    loadout.shirt,
    loadout.armor,
    loadout.showVanityOverArmor,
    loadout.equippedDyes,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={size}
      height={size}
      className="w-full h-full object-contain pointer-events-none"
      style={{ imageRendering: 'pixelated' }}
    />
  );
};
