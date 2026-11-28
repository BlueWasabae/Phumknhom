import React, { useEffect, useState } from 'react';
import type { PlayerState, ZoneType } from '@shared/types';
import { getVillageMapOrDefault } from '@shared/worldMapData';
import { getKhmerWorldOrDefault } from '@shared/khmerWorlds';
import { EventBus, type MinimapTelemetryPayload } from '../game/EventBus';
import type { SeasonClockSnapshot } from '../game/systems/SeasonClock';

interface MinimapRadarProps {
  player: PlayerState;
  zone: ZoneType;
  seasonSnap: SeasonClockSnapshot;
  compact?: boolean;
  onOpenWorldMap: () => void;
  onOpenSettings: () => void;
}

const DEFAULT_TELEMETRY: MinimapTelemetryPayload = {
  mapId: 'central_plaza',
  px: 0.5,
  py: 0.52,
  facing: 'down',
  blips: [
    { x: 0.5, y: 0.24, kind: 'portal', label: 'North Gate' },
    { x: 0.82, y: 0.52, kind: 'portal', label: 'East Gate' },
    { x: 0.22, y: 0.54, kind: 'npc', label: 'Villager' },
    { x: 0.68, y: 0.36, kind: 'boss', label: 'Boss Shrine' },
  ],
};

/**
 * Update 3.8 — Circular Angkor Glass & Gold Minimap Radar (112px desktop / 84px mobile).
 * Displays live player arrow, green NPC dots, gold Gateway arrows, red pulsing Boss Shrines,
 * plus Map Name, Day/Night + Weather Icon, and Exploration % tucked cleanly beneath.
 */
export const MinimapRadar: React.FC<MinimapRadarProps> = ({
  player,
  zone,
  seasonSnap,
  compact = false,
  onOpenWorldMap,
  onOpenSettings,
}) => {
  const [telemetry, setTelemetry] = useState<MinimapTelemetryPayload>(DEFAULT_TELEMETRY);

  useEffect(() => {
    const unsub = EventBus.on('minimap:telemetry', (payload) => {
      setTelemetry(payload);
    });
    return unsub;
  }, []);

  const currentMap = getVillageMapOrDefault(player.currentMapId);
  const zoneTitle =
    zone === 'overworld'
      ? currentMap.name
      : zone === 'khmer_world'
        ? getKhmerWorldOrDefault(player.currentWorldId).name
        : zone === 'farm'
          ? 'My Homestead'
          : zone === 'house'
            ? 'Stilt House'
            : zone === 'dungeon'
              ? 'Boss Arena'
              : zone === 'world_boss'
                ? 'World Boss'
                : zone === 'tower'
                  ? 'Pagoda Tower'
                  : zone === 'cavern'
                    ? 'Ancient Cavern'
                    : zone === 'club'
                      ? 'Night Club'
                      : 'Village';

  const mapKey = player.currentMapId ?? 'central_plaza';
  const rawExplore = player.mapExplorationPct?.[mapKey];
  const explorationPct =
    typeof rawExplore === 'number'
      ? Math.min(100, Math.max(12, Math.round(rawExplore)))
      : Math.min(100, Math.max(18, Math.round(((player.discoveredBiomes?.length ?? 1) / 9) * 100)));

  const arrowDeg =
    telemetry.facing === 'up'
      ? 0
      : telemetry.facing === 'right'
        ? 90
        : telemetry.facing === 'down'
          ? 180
          : 270;

  // Map normalized world coords into radar SVG viewBox (0..100) centered on map
  const px = 12 + telemetry.px * 76;
  const py = 12 + telemetry.py * 76;

  return (
    <div className="pointer-events-auto flex flex-col items-end gap-1 select-none">
      {/* Circular Radar Dish */}
      {!compact && (
        <button
          type="button"
          onClick={onOpenWorldMap}
          title={`${zoneTitle} — Click to open Fullscreen World Map [M]`}
          className="group relative w-[84px] h-[84px] sm:w-[112px] sm:h-[112px] rounded-full bg-[#16110e]/85 backdrop-blur-md border-2 border-[#d4af37]/75 shadow-[0_10px_28px_rgba(0,0,0,0.62),inset_0_0_18px_rgba(212,175,55,0.16)] overflow-hidden transition duration-150 hover:border-[#f7dc84] hover:shadow-[0_0_22px_rgba(212,175,55,0.42)] active:scale-95 cursor-pointer"
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            <defs>
              <radialGradient id="angkorRadarBg" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#261e16" stopOpacity="0.92" />
                <stop offset="70%" stopColor="#17120e" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0d0907" stopOpacity="0.98" />
              </radialGradient>
            </defs>

            {/* Dish background & map outline */}
            <circle cx="50" cy="50" r="48" fill="url(#angkorRadarBg)" />
            <rect
              x="12"
              y="14"
              width="76"
              height="72"
              rx="10"
              fill="rgba(52, 78, 54, 0.24)"
              stroke="rgba(212, 175, 55, 0.34)"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            {/* Radar concentric rings & crosshairs */}
            <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(212,175,55,0.16)" strokeWidth="0.8" />
            <circle cx="50" cy="50" r="15" fill="none" stroke="rgba(212,175,55,0.14)" strokeWidth="0.8" />
            <line x1="50" y1="6" x2="50" y2="94" stroke="rgba(212,175,55,0.12)" strokeWidth="0.7" />
            <line x1="6" y1="50" x2="94" y2="50" stroke="rgba(212,175,55,0.12)" strokeWidth="0.7" />

            {/* Blips: NPCs (green dots), Gateways (gold arrows), Boss Shrines (red pulse), Campfires (orange) */}
            {zone === 'overworld' &&
              telemetry.blips.map((b, i) => {
                const bx = 12 + b.x * 76;
                const by = 12 + b.y * 76;
                if (b.kind === 'npc') {
                  return <circle key={`n_${i}`} cx={bx} cy={by} r="2.2" fill="#34d399" opacity="0.92" />;
                }
                if (b.kind === 'boss') {
                  return (
                    <g key={`b_${i}`}>
                      <circle cx={bx} cy={by} r="5.2" fill="#ef4444" opacity="0.28">
                        <animate attributeName="r" values="3.5;7;3.5" dur="1.4s" repeatCount="indefinite" />
                        <animate attributeName="opacity" values="0.45;0.08;0.45" dur="1.4s" repeatCount="indefinite" />
                      </circle>
                      <circle cx={bx} cy={by} r="2.6" fill="#f43f5e" stroke="#fef08a" strokeWidth="0.7" />
                    </g>
                  );
                }
                if (b.kind === 'campfire') {
                  return <circle key={`c_${i}`} cx={bx} cy={by} r="2.5" fill="#fb923c" stroke="#fef08a" strokeWidth="0.6" />;
                }
                // Gateway gold diamond/arrow
                return (
                  <polygon
                    key={`p_${i}`}
                    points={`${bx},${by - 3.2} ${bx + 2.8},${by} ${bx},${by + 3.2} ${bx - 2.8},${by}`}
                    fill="#f7dc84"
                    stroke="#78350f"
                    strokeWidth="0.6"
                  />
                );
              })}

            {/* Directional Golden Player Arrow */}
            <g transform={`translate(${px}, ${py}) rotate(${arrowDeg})`}>
              <circle cx="0" cy="0" r="6" fill="rgba(247,220,132,0.22)" />
              <polygon
                points="0,-5.5 4.2,4.5 0,2.2 -4.2,4.5"
                fill="#fef08a"
                stroke="#16110e"
                strokeWidth="1"
              />
            </g>

            {/* Cardinal N indicator */}
            <text
              x="50"
              y="10.5"
              textAnchor="middle"
              fill="#f7dc84"
              fontSize="7"
              fontWeight="bold"
              fontFamily="monospace"
            >
              N
            </text>
          </svg>

          {/* Subtle gold outer bezel reflection */}
          <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-[#f7dc84]/35" />
        </button>
      )}

      {/* Map Name + Day/Night Weather + Exploration % Pill */}
      <div className="angkor-glass px-2.5 py-1 rounded-xl flex items-center gap-1.5 text-[10px] font-display font-bold max-w-[190px]">
        <button
          type="button"
          onClick={onOpenWorldMap}
          className="text-[#f7dc84] hover:text-white truncate cursor-pointer transition"
          title="Open World Map [M]"
        >
          {zone === 'overworld' ? `${currentMap.icon} ` : ''}
          {zoneTitle}
        </button>
        <span className="w-px h-3 bg-[#d4af37]/30 shrink-0" />
        <button
          type="button"
          onClick={onOpenSettings}
          title={`${seasonSnap.season.name} · Day ${seasonSnap.dayOfSeason}/14 · ${seasonSnap.periodLabel} (${seasonSnap.timeText})`}
          className="inline-flex items-center gap-0.5 text-amber-100/90 hover:text-white shrink-0 cursor-pointer"
        >
          <span>{seasonSnap.season.icon}</span>
          <span>{seasonSnap.period === 'night' ? seasonSnap.lunarIcon : seasonSnap.periodIcon}</span>
        </button>
        <span
          className="px-1 py-0.2 rounded bg-[#d4af37]/20 border border-[#d4af37]/40 text-[#f7dc84] font-mono text-[9px] angkor-tabular shrink-0"
          title="Map Exploration Progress"
        >
          {explorationPct}%
        </span>
      </div>
    </div>
  );
};
