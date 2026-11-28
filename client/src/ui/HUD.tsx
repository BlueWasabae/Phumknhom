import React, { useEffect, useState } from 'react';
import type { CombatHitResult, DifficultyMode, EmoteSymbol, PlayerState, ZoneType } from '@shared/types';
import {
  calculateCoopBossHp,
  calculateDamageTaken,
  calculateEffectiveDR,
  calculatePlayerDamage,
} from '@shared/balanceFormulas';
import { KHMER_CLASSES } from '@shared/khmerClasses';
import { getKhmerWorldOrDefault } from '@shared/khmerWorlds';
import { getVillageMapOrDefault } from '@shared/worldMapData';
import {
  ALL_SKILL_IDS,
  SKILL_DEFINITIONS,
  computeVillageToDungeonBridge,
  getAvailableTalentPoints,
} from '@shared/skillTrees';
import { ROW_CROP_LIST } from '../data/cropsAndArtisan';
import { STREET_SNACKS, countInventoryAnyQuality } from '../data/recipes';
import {
  Award,
  Backpack,
  BookOpen,
  Camera,
  ClipboardList,
  Cloud,
  Coins,
  Crown,
  Download,
  FastForward,
  Gamepad2,
  Gem,
  Gift,
  Globe2,
  Hammer,
  Heart,
  LogIn,
  Mail,
  Map as MapIcon,
  Maximize2,
  Menu,
  MessageCircle,
  Minimize2,
  Shield,
  Smile,
  Sparkles,
  Sprout,
  Store,
  Swords,
  Timer,
  User,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { countClaimableBounties } from '@shared/bounties';
import { getDailyLoginStatus } from '@shared/loginRewards';
import { countClaimablePassRewards, getSeasonPassTierFromXp } from '@shared/seasonPass';
import { ACHIEVEMENT_LIST } from '@shared/achievements';
import {
  EventBus,
  type BossHudPayload,
  type ClassMeterPayload,
  type FarmToolMode,
  type NetworkStatusPayload,
  type SignatureSkillHudPayload,
} from '../game/EventBus';
import {
  BGM_TRACK_META,
  soundManager,
  type AudioSettings,
  type BgmTrack,
} from '../game/systems/SoundManager';
import { vfxManager, type FpsSnapshot, type VfxQualityMode } from '../game/animations/VFXManager';
import { KHMER_SIGNATURE_SKILLS } from '../game/animations/ClassCombatVFX';
import { worldEventManager } from '../game/systems/WorldEventManager';
import { worldBossManager } from '../game/systems/WorldBossManager';
import type { WorldBossStatusSnapshot } from '@shared/worldBossData';
import {
  WORLD_EVENT_LIST,
  type ActiveWorldEventSnapshot,
  type WorldEventId,
} from '@shared/worldEvents';
import {
  KHMER_FESTIVALS,
  KHMER_FESTIVAL_LIST,
  type FestivalId,
} from '@shared/festivals';
import {
  SEASONS,
  SEASON_ORDER,
  seasonClock,
  type DayPeriod,
  type SeasonClockSnapshot,
  type SeasonId,
} from '../game/systems/SeasonClock';
import { NativeDialog } from './NativeDialog';
import { MinimapRadar } from './MinimapRadar';
import { ActionHotbar } from './ActionHotbar';
import { HeroPortraitAvatar } from './components/HeroPortraitAvatar';

const HUD_SCALE_KEY = 'phum_khnhom_hud_scale_v1';
const HUD_COMPACT_KEY = 'phum_khnhom_hud_compact_v1';

interface HUDProps {
  player: PlayerState;
  zone: ZoneType;
  networkStatus: NetworkStatusPayload;
  authUsername: string | null;
  saveStatus: 'guest' | 'saving' | 'saved';
  inboxCount: number;
  chatOpen: boolean;
  onToggleChat: () => void;
  touchUiEnabled: boolean;
  onToggleTouchUi: () => void;
  lastHit: CombatHitResult | null;
  classMeter: ClassMeterPayload;
  bossHud: BossHudPayload | null;
  selectedCropId: string;
  farmToolMode: FarmToolMode;
  onSelectFarmSeed: (cropId: string, toolMode: FarmToolMode) => void;
  onEatQuickSlot: (slotIndex: 0 | 1 | 2) => void;
  onOpenProfile: () => void;
  onOpenInventory: () => void;
  onOpenWardrobe: () => void;
  onOpenFarmModal: () => void;
  onOpenSkills: () => void;
  onOpenAreaSwitcher: () => void;
  onOpenFriends: () => void;
  onOpenInbox: () => void;
  onOpenAuth: () => void;
  onOpenMarket: () => void;
  onOpenAuctionHouse?: () => void;
  onOpenMailbox?: () => void;
  unclaimedMailCount?: number;
  onOpenBestiary: () => void;
  onOpenDiamondStore: () => void;
  onOpenWorldMap: () => void;
  onOpenServerCity: () => void;
  onOpenReforge: () => void;
  onOpenClubGames: () => void;
  onOpenHouseDecor?: () => void;
  onInviteFriendsHome?: () => void;
  onOpenLeaderboard?: () => void;
  onOpenPagodaTower?: () => void;
  onOpenMuseum?: () => void;
  onOpenNightMarket?: () => void;
  onOpenFestival?: () => void;
  onOpenKrom?: () => void;
  onOpenKromWar?: () => void;
  onOpenPetEvolution?: () => void;
  onOpenInstrumentJam?: () => void;
  onOpenPetRace?: () => void;
  onOpenYardDecor?: () => void;
  onOpenArena?: () => void;
  onOpenEmoteWheel?: () => void;
  onOpenFloatingMarket?: () => void;
  onOpenSbekThom?: () => void;
  onStartDeliveryRun?: () => void;
  onOpenKiteWorkshop?: () => void;
  onOpenPartyHost?: () => void;
  onOpenFolkGames?: () => void;
  onOpenDyeStudio?: () => void;
  onOpenExplorerJournal?: () => void;
  onOpenArtisanWorkshop?: () => void;
  onOpenPatchNotes?: () => void;
  onOpenFeedback?: () => void;
  onOpenScryingMirror?: () => void;
  onOpenTukTukCart?: () => void;
  onOpenTreasureMap?: () => void;
  onOpenRunway?: () => void;
  onOpenBond?: () => void;
  onOpenBounties?: () => void;
  onOpenPromo?: () => void;
  onOpenAdmin?: () => void;
  onOpenDailyLogin?: () => void;
  onOpenSeasonPass?: () => void;
  onOpenAchievements?: () => void;
  onOpenPortableBank?: () => void;
  onOpenReliquary?: () => void;
  onOpenAwakening?: () => void;
  onGrantTestAwakeningKit?: () => void;
  onTogglePhotoMode?: () => void;
  canInstallPwa?: boolean;
  onInstallPwa?: () => void;
  onToggleMount?: () => void;
  onFastForwardFarm: () => void;
}

const EMOTES: EmoteSymbol[] = ['👋', '😄', '❤️', '🔥'];
const DIFFICULTIES: DifficultyMode[] = ['normal', 'expert', 'mythic', 'death'];

export const HUD: React.FC<HUDProps> = ({
  player,
  zone,
  networkStatus,
  authUsername,
  saveStatus,
  inboxCount,
  chatOpen,
  onToggleChat,
  touchUiEnabled,
  onToggleTouchUi,
  lastHit,
  classMeter,
  bossHud,
  selectedCropId,
  farmToolMode,
  onSelectFarmSeed,
  onEatQuickSlot,
  onOpenProfile,
  onOpenInventory,
  onOpenWardrobe,
  onOpenFarmModal,
  onOpenSkills,
  onOpenAreaSwitcher,
  onOpenFriends,
  onOpenInbox,
  onOpenAuth,
  onOpenMarket,
  onOpenAuctionHouse,
  onOpenMailbox,
  unclaimedMailCount = 0,
  onOpenBestiary,
  onOpenDiamondStore,
  onOpenWorldMap,
  onOpenServerCity,
  onOpenReforge,
  onOpenClubGames,
  onOpenHouseDecor,
  onInviteFriendsHome,
  onOpenLeaderboard,
  onOpenPagodaTower,
  onOpenMuseum,
  onOpenNightMarket,
  onOpenFestival,
  onOpenKrom,
  onOpenKromWar,
  onOpenPetEvolution,
  onOpenInstrumentJam,
  onOpenPetRace,
  onOpenYardDecor,
  onOpenArena,
  onOpenEmoteWheel,
  onOpenFloatingMarket,
  onOpenSbekThom,
  onStartDeliveryRun,
  onOpenKiteWorkshop,
  onOpenPartyHost,
  onOpenFolkGames,
  onOpenDyeStudio,
  onOpenExplorerJournal,
  onOpenArtisanWorkshop,
  onOpenPatchNotes,
  onOpenFeedback,
  onOpenScryingMirror,
  onOpenTukTukCart,
  onOpenTreasureMap,
  onOpenRunway,
  onOpenBond,
  onOpenBounties,
  onOpenPromo,
  onOpenAdmin,
  onOpenDailyLogin,
  onOpenSeasonPass,
  onOpenAchievements,
  onOpenPortableBank,
  onOpenReliquary,
  onOpenAwakening,
  onGrantTestAwakeningKit,
  onTogglePhotoMode,
  canInstallPwa,
  onInstallPwa,
  onToggleMount,
  onFastForwardFarm,
}) => {
  const [menuDropdownOpen, setMenuDropdownOpen] = useState(false);
  const [menuCategory, setMenuCategory] = useState<'adventure' | 'craft' | 'trade' | 'culture' | 'system'>('adventure');
  const [balanceModalOpen, setBalanceModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => soundManager.getSettings());
  const [vfxQuality, setVfxQuality] = useState<VfxQualityMode>(() => vfxManager.getQuality());
  const [fpsSnap, setFpsSnap] = useState<FpsSnapshot>(() => vfxManager.getFpsSnapshot());
  const [sigSkillState, setSigSkillState] = useState<SignatureSkillHudPayload | null>(null);
  const [seasonSnap, setSeasonSnap] = useState<SeasonClockSnapshot>(() => seasonClock.getSnapshot());
  const [activeWorldEvent, setActiveWorldEvent] = useState<ActiveWorldEventSnapshot | null>(() =>
    worldEventManager.getActiveEvent()
  );
  const [worldBossSnap, setWorldBossSnap] = useState<WorldBossStatusSnapshot>(() =>
    worldBossManager.getStatus()
  );
  const [blackMarketSnap, setBlackMarketSnap] = useState(() =>
    worldEventManager.getBlackMarketSnapshot()
  );
  const [emoteOpen, setEmoteOpen] = useState(false);
  const [audioPopoverOpen, setAudioPopoverOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [previewDiff, setPreviewDiff] = useState<DifficultyMode>('normal');
  const [previewParty, setPreviewParty] = useState(2);
  const [now, setNow] = useState(() => Date.now());
  const [hudScale, setHudScale] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem(HUD_SCALE_KEY));
      return saved === 0.85 || saved === 1 || saved === 1.15 ? saved : 1;
    } catch {
      return 1;
    }
  });
  const [compactHud, setCompactHud] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(HUD_COMPACT_KEY) === '1';
    } catch {
      return false;
    }
  });

  const updateHudScale = (val: number) => {
    setHudScale(val);
    try {
      window.localStorage.setItem(HUD_SCALE_KEY, String(val));
    } catch {
      // ignore
    }
  };
  const toggleCompactHud = () => {
    setCompactHud((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(HUD_COMPACT_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const syncFs = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      setIsFullscreen(Boolean(document.fullscreenElement || doc.webkitFullscreenElement));
    };
    syncFs();
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs as EventListener);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs as EventListener);
    };
  }, []);

  const toggleFullscreen = async () => {
    soundManager.playSfx('click');
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null;
      webkitExitFullscreen?: () => Promise<void> | void;
    };
    const rootEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
    };
    try {
      if (document.fullscreenElement || doc.webkitFullscreenElement) {
        if (document.exitFullscreen) await document.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else if (rootEl.requestFullscreen) {
        await rootEl.requestFullscreen();
        try {
          const orientation = screen.orientation as ScreenOrientation & {
            lock?: (mode: string) => Promise<void>;
          };
          await orientation?.lock?.('landscape');
        } catch {
          // Orientation lock is optional and unsupported on desktop/iOS
        }
      } else if (rootEl.webkitRequestFullscreen) {
        await rootEl.webkitRequestFullscreen();
      } else {
        EventBus.emit('ui:toast', {
          text: '📱 On iPhone Safari, tap Share → "Add to Home Screen" for full edge-to-edge fullscreen!',
        });
      }
    } catch {
      EventBus.emit('ui:toast', {
        text: '📱 Tap Share → "Add to Home Screen" on mobile for full edge-to-edge fullscreen!',
      });
    }
  };

  useEffect(() => {
    const unsubAudio = soundManager.subscribe(setAudioSettings);
    const unsubVfx = vfxManager.subscribe(setVfxQuality);
    const unsubFps = vfxManager.subscribeFps(setFpsSnap);
    const unsubSig = EventBus.on('combat:signatureSkillState', setSigSkillState);
    const unsubSeason = seasonClock.subscribe(setSeasonSnap);
    const unsubEvent = worldEventManager.subscribe(setActiveWorldEvent);
    const unsubWorldBoss = worldBossManager.subscribe(setWorldBossSnap);
    const unsubBlackMarket = worldEventManager.subscribeBlackMarket(setBlackMarketSnap);
    const id = window.setInterval(() => {
      setNow(Date.now());
      setSeasonSnap(seasonClock.getSnapshot());
    }, 250);
    return () => {
      unsubAudio();
      unsubVfx();
      unsubFps();
      unsubSig();
      unsubSeason();
      unsubEvent();
      unsubWorldBoss();
      unsubBlackMarket();
      window.clearInterval(id);
    };
  }, []);

  const bridge = computeVillageToDungeonBridge(player, now);
  const activeBuffs = player.activeBuffs.filter((b) => b.expiresAt > now);
  const unspentSkillPoints = ALL_SKILL_IDS.reduce(
    (sum, id) => sum + getAvailableTalentPoints(player.skills.skills[id]),
    0
  );
  const effectiveMaxHp = bridge.effectiveMaxHp;
  const hpPct = Math.max(0, Math.min(100, (player.hp / Math.max(1, effectiveMaxHp)) * 100));
  const [lagHpPct, setLagHpPct] = useState(hpPct);
  useEffect(() => {
    if (hpPct < lagHpPct) {
      const t = window.setTimeout(() => setLagHpPct(hpPct), 140);
      return () => window.clearTimeout(t);
    }
    setLagHpPct(hpPct);
  }, [hpPct, lagHpPct]);

  const energyPct = Math.max(0, Math.min(100, player.lifeStats.healthy));
  const xpForNext = Math.max(100, player.level * 120);
  const xpPct = Math.max(4, Math.min(100, Math.round(((player.xp % xpForNext) / xpForNext) * 100)));
  const activeClassDef = KHMER_CLASSES[player.activeClass];
  const classPortraitIcon =
    player.activeClass === 'lbokator'
      ? '⚔️'
      : player.activeClass === 'shadow'
        ? '🗡️'
        : player.activeClass === 'archer'
          ? '🏹'
          : player.activeClass === 'mystic'
            ? '🔮'
            : '🐾';

  const countItem = (itemId: string) =>
    player.inventory.filter((i) => i.itemId === itemId).reduce((acc, i) => acc + i.quantity, 0);

  const formatCountdown = (ms: number) => {
    const sec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const sampleHit = calculatePlayerDamage({
    weaponBase: player.weapon.baseDamage,
    upgradeLevel: player.weapon.upgradeLevel,
    flatBonuses: bridge.flatDamageBonus,
    skillPct: bridge.classSkillDamagePct,
    armorPct: player.armorDamagePct,
    snackBuffPct: bridge.snackAttackPct,
    enemyDefense: 8,
    armorPen: player.weapon.armorPen,
    critChance: bridge.effectiveCritChance,
    critMultiplier: bridge.critMultiplier,
    isCritOverride: false,
    rng: () => 0.5,
  });
  const sampleCrit = calculatePlayerDamage({
    weaponBase: player.weapon.baseDamage,
    upgradeLevel: player.weapon.upgradeLevel,
    flatBonuses: bridge.flatDamageBonus,
    skillPct: bridge.classSkillDamagePct,
    armorPct: player.armorDamagePct,
    snackBuffPct: bridge.snackAttackPct,
    enemyDefense: 8,
    armorPen: player.weapon.armorPen,
    critChance: bridge.effectiveCritChance,
    critMultiplier: bridge.critMultiplier,
    isCritOverride: true,
    rng: () => 0.5,
  });
  const sampleEffectiveDr = Math.round(calculateEffectiveDR(0.25 + bridge.rawDRBonus) * 1000) / 10;
  const sampleDamageTaken = calculateDamageTaken({
    bossAttack: 24,
    currentDefense: player.defense,
    rawDR: 0.25 + bridge.rawDRBonus,
    difficulty: previewDiff,
  });
  const sampleCoopBossHp = calculateCoopBossHp(4500, previewParty, previewDiff);

  const stanceLabel =
    classMeter.lbokatorStance === 3
      ? 'Hanuman Slam'
      : classMeter.lbokatorStance === 2
      ? 'Crocodile Pierce'
      : 'Lion Strike';

  const cityLabel =
    player.cityServer === 'siem_reap'
      ? 'Siem Reap'
      : player.cityServer === 'kampot'
      ? 'Kampot'
      : player.cityServer === 'battambang'
      ? 'Battambang'
      : 'Phnom Penh';

  const contextualLiveStrip = (
    <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 max-w-full">
      {/* Compact City + Area / Online Pill */}
      <div className="angkor-glass px-2.5 py-1 rounded-full flex items-center gap-1.5 text-[10px] font-display font-bold">
        <button
          type="button"
          onClick={onOpenServerCity}
          title="Switch Cambodian City Server"
          className="text-[#f7dc84] hover:text-white cursor-pointer transition"
        >
          🌏 {cityLabel}
        </button>
        <span className="w-px h-3 bg-[#d4af37]/30" />
        <button
          type="button"
          onClick={onOpenAreaSwitcher}
          title={
            networkStatus.online
              ? `Connected to ${networkStatus.areaId} (${networkStatus.playerCount} online)`
              : networkStatus.reconnecting
                ? `Reconnecting...`
                : 'Offline Mode — Click to switch Area'
          }
          className="inline-flex items-center gap-1 text-amber-100/90 hover:text-white cursor-pointer transition"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              networkStatus.online
                ? 'bg-emerald-400 shadow-[0_0_6px_#34d399] animate-pulse'
                : networkStatus.reconnecting
                  ? 'bg-amber-400 animate-ping'
                  : 'bg-stone-400'
            }`}
          />
          <span>
            {zone === 'overworld'
              ? `${networkStatus.areaId}`
              : zone === 'farm'
                ? `Farm Lv.${player.lifeStats.farmLevel}`
                : zone === 'house'
                  ? 'Stilt House'
                  : zone === 'dungeon'
                    ? 'Boss Arena'
                    : zone.toUpperCase()}
          </span>
          <span className="opacity-70 hidden sm:inline">
            · {networkStatus.online ? `${networkStatus.playerCount}` : 'Offline'}
          </span>
        </button>
      </div>

      {zone === 'farm' && onOpenYardDecor && (
        <button
          type="button"
          onClick={onOpenYardDecor}
          className="angkor-glass-btn px-2.5 py-1 rounded-full text-emerald-200 font-display font-bold text-[10px] cursor-pointer"
        >
          🌺 Decorate Yard
        </button>
      )}

      {zone === 'pet_race' && (
        <button
          type="button"
          onClick={() =>
            EventBus.emit('travel:execute', {
              method: 'mirror',
              destinationLabel: 'Green Park',
              targetZone: 'overworld',
              mapId: 'green_park',
            })
          }
          className="angkor-gold-cta px-2.5 py-1 rounded-full font-display font-bold text-[10px] cursor-pointer"
        >
          ← Exit Race
        </button>
      )}

      {zone === 'krom_hall' && (
        <button
          type="button"
          onClick={() =>
            EventBus.emit('travel:execute', {
              method: 'mirror',
              destinationLabel: 'Central Plaza',
              targetZone: 'overworld',
              mapId: 'central_plaza',
            })
          }
          className="angkor-gold-cta px-2.5 py-1 rounded-full font-display font-bold text-[10px] cursor-pointer"
        >
          ← Exit Guild Hall
        </button>
      )}

      {zone === 'festival_race' && (
        <button
          type="button"
          onClick={() =>
            EventBus.emit('travel:execute', {
              method: 'mirror',
              destinationLabel: 'Green Park Pier',
              targetZone: 'overworld',
              mapId: 'green_park',
            })
          }
          className="angkor-gold-cta px-2.5 py-1 rounded-full font-display font-bold text-[10px] cursor-pointer"
        >
          ← Exit to Green Park
        </button>
      )}

      {zone === 'house' && (
        <div className="flex items-center gap-1.5">
          {onOpenHouseDecor && (
            <button
              type="button"
              onClick={onOpenHouseDecor}
              className="angkor-gold-cta px-2.5 py-1 rounded-full font-display font-bold text-[10px] cursor-pointer"
            >
              🛋️ Decorate
            </button>
          )}
          {onInviteFriendsHome && (
            <button
              type="button"
              onClick={onInviteFriendsHome}
              className="angkor-glass-btn px-2.5 py-1 rounded-full text-sky-200 font-display font-bold text-[10px] cursor-pointer"
            >
              👥 Invite Friends
            </button>
          )}
        </div>
      )}

      {zone === 'overworld' && onOpenLeaderboard && !compactHud && (
        <button
          type="button"
          onClick={onOpenLeaderboard}
          title="View Plaza TOP TEN Hall of Fame"
          className="hidden xl:inline-flex angkor-glass-btn px-2.5 py-1 rounded-full text-[#f7dc84] font-display font-bold text-[10px] cursor-pointer"
        >
          🏛️ TOP 10
        </button>
      )}

      {zone === 'overworld' &&
        onOpenTukTukCart &&
        (player.currentMapId === 'temple_district' || player.currentMapId === 'central_plaza') && (
          <button
            type="button"
            onClick={onOpenTukTukCart}
            className="hidden xl:inline-flex angkor-glass-btn px-2.5 py-1 rounded-full text-orange-200 font-display font-bold text-[10px] cursor-pointer"
          >
            🚕 Food Cart
          </button>
        )}

      {zone === 'overworld' && onOpenTreasureMap && player.activeTreasureMap && (
        <button
          type="button"
          onClick={onOpenTreasureMap}
          className="angkor-gold-cta px-2.5 py-1 rounded-full font-display font-bold text-[10px] cursor-pointer"
        >
          🗺️ Map Clue
        </button>
      )}

      {worldBossSnap.active && zone !== 'world_boss' && (
        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('victory');
            EventBus.emit('worldBoss:enterRequest');
          }}
          className="px-2.5 py-1 rounded-full bg-gradient-to-r from-cyan-400 via-[#f7dc84] to-cyan-400 hover:brightness-110 text-[#16110e] border border-white/80 font-display font-black text-[10px] shadow-[0_0_14px_rgba(34,211,238,0.5)] animate-pulse cursor-pointer transition"
        >
          🐉 World Boss ({Math.max(0, Math.round((worldBossSnap.hp / Math.max(1, worldBossSnap.maxHp)) * 100))}% · {formatCountdown(worldBossSnap.remainingMs)})
        </button>
      )}

      {blackMarketSnap.active && (
        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('magic');
            EventBus.emit('travel:execute', {
              method: 'pylon',
              destinationLabel: 'Misty Bamboo Forest (Black Market)',
              targetZone: 'overworld',
              mapId: 'bamboo_forest',
            });
          }}
          className="px-2.5 py-1 rounded-full bg-[#16110e]/90 border border-[#d4af37] text-[#f7dc84] font-display font-bold text-[10px] animate-pulse cursor-pointer"
        >
          🏮 Black Market (Bamboo)
        </button>
      )}

      {unclaimedMailCount > 0 && onOpenMailbox && (
        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('click');
            onOpenMailbox();
          }}
          className="px-2.5 py-1 rounded-full bg-sky-500/90 hover:bg-sky-400 text-[#16110e] border border-sky-200 font-display font-bold text-[10px] animate-pulse cursor-pointer"
        >
          📬 Claim Mail ({unclaimedMailCount})
        </button>
      )}

      {activeWorldEvent && (
        <button
          type="button"
          onClick={() => {
            soundManager.playSfx('click');
            if (activeWorldEvent.eventId === 'khmer_night_market' && onOpenNightMarket) {
              onOpenNightMarket();
              return;
            }
            const targetMap = activeWorldEvent.def.targetMaps[0] ?? 'wild_frontier';
            EventBus.emit('travel:execute', {
              method: 'pylon',
              destinationLabel: `${activeWorldEvent.def.name} (${targetMap.replace(/_/g, ' ')})`,
              targetZone: 'overworld',
              mapId: targetMap,
            });
          }}
          className={`px-2.5 py-1 rounded-full border font-display font-bold text-[10px] shadow-sm animate-pulse cursor-pointer transition ${activeWorldEvent.def.pillBgClass}`}
        >
          {activeWorldEvent.def.icon} {activeWorldEvent.def.name}{' '}
          {activeWorldEvent.eventId === 'golden_frog_rain'
            ? `(${activeWorldEvent.progressCount}/15)`
            : activeWorldEvent.eventId === 'crimson_eclipse'
              ? `(${activeWorldEvent.progressCount}⚔)`
              : ''}{' '}
          · {formatCountdown(activeWorldEvent.remainingMs)}
        </button>
      )}

      {seasonSnap.activeFestival && onOpenFestival && zone === 'overworld' && (() => {
        const fDef = KHMER_FESTIVALS[seasonSnap.activeFestival];
        return (
          <button
            type="button"
            onClick={() => {
              soundManager.playSfx('click');
              onOpenFestival();
            }}
            className={`px-2.5 py-1 rounded-full border font-display font-bold text-[10px] shadow-sm cursor-pointer transition ${fDef.pillBgClass}`}
          >
            {fDef.icon} {fDef.shortTag}
          </button>
        );
      })()}
    </div>
  );

  const claimableBounties = countClaimableBounties(player);
  const dailyLoginStatus = getDailyLoginStatus(player);
  const claimablePass = countClaimablePassRewards(player);
  const seasonPassInfo = getSeasonPassTierFromXp(player.seasonPassXp ?? 0);
  const totalMenuAlerts =
    claimableBounties +
    (dailyLoginStatus.claimedToday ? 0 : 1) +
    claimablePass +
    inboxCount +
    unclaimedMailCount;

  const isVipActive = Boolean(player.villagePassUntil && player.villagePassUntil > now);
  const isKulenActive = Boolean(player.kulenBlessingUntil && player.kulenBlessingUntil > now);
  const isMonsoonLuck = Boolean(seasonSnap.season.autoWatersFarm);

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-6 z-20 w-full max-w-full box-border px-2.5 sm:px-3.5 pt-1.5 flex flex-col gap-1.5">
        {/* TOP 3-ZONE ROW: TOP-LEFT HERO PORTRAIT & BARS | TOP-CENTER CONTEXTUAL | TOP-RIGHT CURRENCY + UTILITIES + MINIMAP */}
        <div className="w-full max-w-full flex items-start justify-between gap-2 min-w-0">
          {/* ==============================================================
              TOP-LEFT CORNER — HERO PORTRAIT, DAMAGE-LAG HP, ENERGY, XP & BUFF STRIP
              ============================================================== */}
          <div
            className="pointer-events-auto flex flex-col items-start gap-1.5 shrink-0"
            style={{ transform: `scale(${hudScale})`, transformOrigin: 'top left' }}
          >
            <div className="angkor-glass p-1.5 sm:p-2 rounded-2xl flex items-center gap-1.5 sm:gap-2.5 min-w-[154px] max-w-[174px] sm:min-w-[258px] sm:max-w-none">
              {/* Circular Gold-Ringed Live Pixel-Art Hero Portrait Frame (Click -> Character Profile) */}
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  onOpenProfile();
                }}
                title={`${player.name} (${activeClassDef.khmerName}) — Click to open Character Profile`}
                className="relative w-[38px] h-[38px] sm:w-[54px] sm:h-[54px] rounded-full bg-gradient-to-b from-[#33261b] via-[#1c1510] to-[#0f0b09] border-2 border-[#d4af37] shadow-[0_0_16px_rgba(212,175,55,0.38),inset_0_0_10px_rgba(247,220,132,0.22)] flex items-center justify-center shrink-0 transition duration-150 hover:border-[#f7dc84] active:scale-95 cursor-pointer"
              >
                <div className="w-full h-full rounded-full overflow-hidden flex items-center justify-center p-0.5">
                  <HeroPortraitAvatar loadout={player.loadout} size={52} />
                </div>
                {/* Class Emblem Mini-Pin */}
                <span className="absolute -top-1 -left-1 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-[#16110e] border border-[#d4af37]/80 flex items-center justify-center text-[9px] sm:text-[10px] shadow">
                  {classPortraitIcon}
                </span>
                {/* Level Pill */}
                <span className="absolute -bottom-1 -right-1 px-1 sm:px-1.5 py-0.2 rounded-full bg-gradient-to-r from-[#b8861e] to-[#f7dc84] text-[#16110e] border border-[#16110e] font-mono font-black text-[8px] sm:text-[9px] leading-tight shadow angkor-tabular">
                  Lv.{player.level}
                </span>
              </button>

              {/* Hero Identity + 3 Bars (Damage-Lag HP, Energy/Stamina, Slim XP) */}
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1 min-w-0">
                    {player.kromTag && (
                      <span className="hidden sm:inline-block px-1 py-0.2 rounded bg-[#d4af37]/20 border border-[#d4af37]/50 text-[#f7dc84] font-mono font-bold text-[9px] shrink-0">
                        [{player.kromTag}]
                      </span>
                    )}
                    <span className="font-display font-bold text-[11px] sm:text-xs text-[#faf5e8] truncate max-w-[96px] sm:max-w-[145px]">
                      {player.name}
                    </span>
                  </div>
                  {isVipActive && (
                    <span className="inline-flex items-center gap-0.5 px-1 sm:px-1.5 py-0.2 rounded-full bg-gradient-to-r from-[#d4af37] to-[#f7dc84] text-[#16110e] font-display font-black text-[8px] shrink-0">
                      <Crown className="w-2.5 h-2.5" /> VIP
                    </span>
                  )}
                </div>

                {/* Animated Crimson HP Bar with Smooth 350ms White/Amber Damage-Lag Trail */}
                <div className="relative h-3.5 sm:h-4 rounded-full bg-[#0d0907]/90 border border-[#d4af37]/40 overflow-hidden shadow-inner">
                  {/* Damage-Lag Trail */}
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-200 via-yellow-100 to-white transition-all duration-[350ms] ease-out"
                    style={{ width: `${lagHpPct}%` }}
                  />
                  {/* Deep Crimson Current HP Fill */}
                  <div
                    className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#7f1d1d] via-[#dc2626] to-[#ef4444] transition-all duration-150"
                    style={{ width: `${hpPct}%` }}
                  />
                  <div className="relative z-10 h-full px-1.5 sm:px-2 flex items-center justify-between text-[9px] sm:text-[10px] font-mono font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] angkor-tabular">
                    <span className="inline-flex items-center gap-0.5">
                      <Heart className="w-2.5 h-2.5 text-rose-200 fill-rose-300" />
                    </span>
                    <span>
                      {Math.min(player.hp, effectiveMaxHp)}/{effectiveMaxHp}
                    </span>
                  </div>
                </div>

                {/* Energy / Stamina Bar (Emerald-Gold) + Slim XP Progress Bar */}
                {!compactHud && (
                  <div className="space-y-1">
                    <div className="relative h-2 rounded-full bg-[#0d0907]/90 border border-emerald-400/35 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-600 via-emerald-400 to-[#f7dc84] transition-all duration-300"
                        style={{ width: `${energyPct}%` }}
                      />
                    </div>
                    <div
                      className="relative h-1.5 rounded-full bg-[#0d0907]/90 border border-[#d4af37]/30 overflow-hidden"
                      title={`XP: ${player.xp % xpForNext} / ${xpForNext}`}
                    >
                      <div
                        className="h-full bg-gradient-to-r from-[#b8861e] via-[#d4af37] to-[#f7dc84] transition-all duration-300"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Active Buff Strip: Compact Square Buff Icons + Countdown Timers */}
            {(activeBuffs.length > 0 || isKulenActive || isVipActive || isMonsoonLuck) && (
              <div className="flex flex-wrap items-center gap-1 max-w-[270px]">
                {isKulenActive && (
                  <div
                    title="Kulen Sacred Blessing (+10% All Skill XP & +10% Boss Defense)"
                    className="angkor-glass px-1.5 py-1 rounded-lg flex flex-col items-center justify-center min-w-[34px] border-[#f7dc84]/60"
                  >
                    <span className="text-xs leading-none">🪷</span>
                    <span className="text-[8px] font-mono font-bold text-[#f7dc84] leading-none mt-0.5 angkor-tabular">
                      {formatCountdown((player.kulenBlessingUntil ?? 0) - now)}
                    </span>
                  </div>
                )}
                {isMonsoonLuck && (
                  <div
                    title="Monsoon Fishing & Farming Synergy Active"
                    className="angkor-glass px-1.5 py-1 rounded-lg flex flex-col items-center justify-center min-w-[34px] border-sky-400/50"
                  >
                    <span className="text-xs leading-none">🌧️</span>
                    <span className="text-[8px] font-mono font-bold text-sky-300 leading-none mt-0.5">
                      LUCK
                    </span>
                  </div>
                )}
                {isVipActive && (
                  <div
                    title="VIP Pass Active (+6 Plots, 0% Market Tax, Portable Vault)"
                    className="angkor-glass px-1.5 py-1 rounded-lg flex flex-col items-center justify-center min-w-[34px] border-[#d4af37]/70"
                  >
                    <span className="text-xs leading-none">👑</span>
                    <span className="text-[8px] font-mono font-bold text-[#f7dc84] leading-none mt-0.5">
                      VIP
                    </span>
                  </div>
                )}
                {activeBuffs.map((buff) => {
                  const detail: string[] = [];
                  if (buff.moveSpeedPct) detail.push(`+${Math.round(buff.moveSpeedPct * 100)}% SPD`);
                  if (buff.attackPct) detail.push(`+${Math.round(buff.attackPct * 100)}% ATK`);
                  if (buff.maxHpPct) detail.push(`+${Math.round(buff.maxHpPct * 100)}% HP`);
                  if (buff.critChanceBonus) {
                    detail.push(
                      buff.snackId?.startsWith('camp_')
                        ? `+${Math.round(buff.critChanceBonus * 100)}% LUCK`
                        : `+${Math.round(buff.critChanceBonus * 100)}% CRIT`
                    );
                  }
                  return (
                    <div
                      key={buff.id}
                      title={`${buff.name}: ${detail.join(' · ')} (${formatCountdown(buff.expiresAt - now)})`}
                      className="angkor-glass px-1.5 py-1 rounded-lg flex flex-col items-center justify-center min-w-[36px] border-emerald-400/55"
                    >
                      <span className="text-xs leading-none">{buff.icon}</span>
                      <span className="text-[8px] font-mono font-bold text-emerald-300 leading-none mt-0.5 angkor-tabular">
                        {formatCountdown(buff.expiresAt - now)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* ==============================================================
              TOP-CENTER — MINIMAL CONTEXTUAL LIVE STRIP (UNOBSTRUCTED SKY)
              ============================================================== */}
          <div className="hidden lg:flex justify-center min-w-0 flex-1 px-2 pt-0.5">
            {contextualLiveStrip}
          </div>

          {/* ==============================================================
              TOP-RIGHT CORNER — CURRENCY STRIP, UTILITY ROW, MENU DRAWER & MINIMAP RADAR
              ============================================================== */}
          <div
            className="pointer-events-auto flex flex-col items-end gap-1 sm:gap-1.5 shrink-0 relative"
            style={{ transform: `scale(${hudScale})`, transformOrigin: 'top right' }}
          >
            {/* Row 1: Compact Currency Strip (Coins C · Gold · Diamonds +) */}
            <div className="angkor-glass px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-xl flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] font-mono font-bold angkor-tabular">
              <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[#f7dc84]" title="Village Coins">
                <Coins className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#d4af37] shrink-0" />
                <span>{player.currencies.coins.toLocaleString()}</span>
                <span className="text-[8px] sm:text-[9px] text-amber-200/70">C</span>
              </span>
              <span className="w-px h-3 bg-[#d4af37]/30" />
              <span className="hidden sm:inline-flex items-center gap-1 text-yellow-300" title="Angkor Gold">
                <span>🪙</span>
                <span>{player.currencies.gold.toLocaleString()}</span>
              </span>
              <span className="hidden sm:inline-block w-px h-3 bg-[#d4af37]/30" />
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  onOpenDiamondStore();
                }}
                title="Open Royal Diamond Store & VIP Pass"
                className="inline-flex items-center gap-0.5 sm:gap-1 text-sky-200 hover:text-white cursor-pointer transition active:scale-95"
              >
                <Gem className="w-3 h-3 text-sky-400 shrink-0" />
                <span>{player.currencies.diamonds.toLocaleString()}</span>
                <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-gradient-to-b from-sky-300 to-sky-500 text-[#16110e] text-[9px] sm:text-[10px] leading-none flex items-center justify-center font-black shadow-[0_0_8px_rgba(56,189,248,0.65)]">
                  +
                </span>
              </button>
              {isVipActive && onOpenPortableBank && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    onOpenPortableBank();
                  }}
                  title="VIP Portable Bank Vault"
                  className="px-1.5 py-0.5 rounded-lg bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/50 text-emerald-200 font-display text-[9px] cursor-pointer"
                >
                  🏦
                </button>
              )}
            </div>

            {/* Row 2: Tight Utility Icon Row (Volume · Photo F9 · Journal J · Map M · Chat · Touch · Fullscreen · MENU) */}
            <div className="flex items-center gap-1 relative">
              <button
                id="btn-hud-audio"
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  soundManager.unlock();
                  soundManager.playSfx('click');
                  setEmoteOpen(false);
                  setMenuDropdownOpen(false);
                  setAudioPopoverOpen((o) => !o);
                }}
                aria-expanded={audioPopoverOpen}
                aria-label="Audio & Volume Controls"
                title="Quick Volume Popover"
                className={`angkor-glass-btn p-1 sm:p-1.5 rounded-xl shrink-0 cursor-pointer ${
                  audioSettings.muted || audioSettings.masterVolume <= 0.01
                    ? 'opacity-80 ring-1 ring-rose-400'
                    : audioPopoverOpen
                      ? 'ring-2 ring-[#f7dc84]'
                      : ''
                }`}
              >
                {audioSettings.muted || audioSettings.masterVolume <= 0.01 ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                )}
              </button>

              {onTogglePhotoMode && (
                <button
                  id="btn-photo-mode"
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playSfx('click');
                    onTogglePhotoMode();
                  }}
                  aria-label="Toggle Photo Mode (F9)"
                  title="Clean Photo Mode (F9)"
                  className="hidden sm:inline-flex angkor-glass-btn p-1.5 rounded-xl shrink-0 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-[#f7dc84]" />
                </button>
              )}

              {onOpenExplorerJournal && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    onOpenExplorerJournal();
                  }}
                  aria-label="Explorer's Journal (J)"
                  title="24-Boss Explorer's Journal (J)"
                  className="hidden sm:inline-flex angkor-glass-btn px-2 py-1.5 rounded-xl font-mono font-bold text-[10px] items-center gap-1 shrink-0 cursor-pointer angkor-tabular"
                >
                  <BookOpen className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-rose-200">
                    {(player.discoveredBosses?.length ?? 1)}/24
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenWorldMap}
                aria-label="World Map (M)"
                title="World Map & Pylons (M)"
                className="angkor-glass-btn p-1 sm:p-1.5 rounded-xl shrink-0 cursor-pointer"
              >
                <MapIcon className="w-3.5 h-3.5 text-emerald-400" />
              </button>

              <button
                type="button"
                onClick={onToggleChat}
                aria-label="Toggle Chat"
                title="Toggle Smart Chat"
                className={`angkor-glass-btn p-1 sm:p-1.5 rounded-xl shrink-0 cursor-pointer ${
                  chatOpen ? 'border-[#f7dc84]' : 'opacity-75'
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 text-sky-300" />
              </button>

              <button
                id="btn-touch-ui"
                type="button"
                data-touch-ui={touchUiEnabled ? 'on' : 'off'}
                aria-pressed={touchUiEnabled}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleTouchUi();
                }}
                className={`hidden sm:inline-flex angkor-glass-btn p-1.5 rounded-xl shrink-0 cursor-pointer ${
                  touchUiEnabled ? 'ring-2 ring-emerald-400 text-emerald-300' : ''
                }`}
                title="Toggle Mobile Touch Controls"
              >
                <Gamepad2 className="w-3.5 h-3.5" />
              </button>

              <button
                id="btn-fullscreen"
                type="button"
                aria-pressed={isFullscreen}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  void toggleFullscreen();
                }}
                aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
                title="Toggle Fullscreen"
                className="hidden sm:inline-flex angkor-glass-btn p-1.5 rounded-xl shrink-0 cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>

              {/* Golden MENU CTA with Live Red Unclaimed Alert Dot */}
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setAudioPopoverOpen(false);
                  setMenuDropdownOpen((o) => !o);
                }}
                className="angkor-gold-cta relative px-2 sm:px-3 py-1 sm:py-1.5 rounded-xl font-display font-black text-[11px] sm:text-xs flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <Menu className="w-3.5 h-3.5 shrink-0" />
                <span>MENU</span>
                {totalMenuAlerts > 0 && (
                  <span
                    title={`${totalMenuAlerts} unclaimed reward(s) or alert(s)`}
                    className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center border border-[#16110e] shadow animate-pulse angkor-tabular"
                  >
                    {totalMenuAlerts > 9 ? '9+' : totalMenuAlerts}
                  </span>
                )}
              </button>

              {/* Volume Quick Popover (Anchored Right) */}
              {audioPopoverOpen && (
                <div
                  id="hud-audio-popover"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => e.stopPropagation()}
                  className="absolute right-0 top-10 w-64 angkor-glass-solid rounded-2xl p-3 z-50 space-y-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#d4af37]/25">
                    <span className="font-display font-bold text-[#f7dc84] flex items-center gap-1.5">
                      {audioSettings.muted ? (
                        <VolumeX className="w-4 h-4 text-rose-400" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-emerald-400" />
                      )}
                      Quick Volume
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => soundManager.toggleMute()}
                        className={`px-2 py-0.5 rounded-lg font-display font-bold text-[10px] border cursor-pointer ${
                          audioSettings.muted
                            ? 'bg-rose-600 text-white border-rose-400'
                            : 'bg-emerald-600 text-white border-emerald-400'
                        }`}
                      >
                        {audioSettings.muted ? 'Unmute' : 'Mute'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setAudioPopoverOpen(false)}
                        className="px-1.5 py-0.5 rounded-lg bg-[#2a2019] hover:bg-rose-600 font-bold text-[10px] text-amber-100 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between font-bold text-amber-100 text-[11px] angkor-tabular">
                      <span>🔊 Master</span>
                      <span className="font-mono text-[#f7dc84]">{Math.round(audioSettings.masterVolume * 100)}%</span>
                    </div>
                    <input
                      id="slider-hud-master"
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioSettings.masterVolume * 100)}
                      onChange={(e) => soundManager.setMasterVolume(Number(e.target.value) / 100)}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between font-bold text-amber-100 text-[11px] angkor-tabular">
                      <span>🎵 Music (BGM)</span>
                      <span className="font-mono text-[#f7dc84]">{Math.round(audioSettings.bgmVolume * 100)}%</span>
                    </div>
                    <input
                      id="slider-hud-bgm"
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioSettings.bgmVolume * 100)}
                      onChange={(e) => soundManager.setBgmVolume(Number(e.target.value) / 100)}
                      className="w-full accent-amber-400 cursor-pointer"
                    />
                  </label>

                  <label className="block space-y-0.5">
                    <div className="flex justify-between font-bold text-amber-100 text-[11px] angkor-tabular">
                      <span>✨ Effects (SFX)</span>
                      <span className="font-mono text-[#f7dc84]">{Math.round(audioSettings.sfxVolume * 100)}%</span>
                    </div>
                    <input
                      id="slider-hud-sfx"
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioSettings.sfxVolume * 100)}
                      onChange={(e) => soundManager.setSfxVolume(Number(e.target.value) / 100)}
                      onMouseUp={() => soundManager.playSfx('click')}
                      className="w-full accent-emerald-400 cursor-pointer"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      setAudioPopoverOpen(false);
                      setSettingsModalOpen(true);
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#d4af37]/20 hover:bg-[#d4af37]/35 border border-[#d4af37]/45 text-[#f7dc84] font-display font-bold text-[10px] cursor-pointer transition"
                  >
                    HUD Scale, Audio &amp; Weather Settings →
                  </button>
                </div>
              )}

              {/* CATEGORIZED 5-TAB ANGKOR GLASS COMMAND DRAWER (Anchored Right) */}
              {menuDropdownOpen && (() => {
                const closeAnd = (fn?: () => void) => () => {
                  soundManager.playSfx('click');
                  setMenuDropdownOpen(false);
                  fn?.();
                };
                const tabs: Array<{
                  id: 'adventure' | 'craft' | 'trade' | 'culture' | 'system';
                  label: string;
                  icon: string;
                  alert?: number;
                }> = [
                  { id: 'adventure', label: 'Adventure', icon: '⚔️', alert: unspentSkillPoints > 0 ? unspentSkillPoints : undefined },
                  { id: 'craft', label: 'Village', icon: '🌾' },
                  { id: 'trade', label: 'Economy', icon: '🪙', alert: unclaimedMailCount > 0 ? unclaimedMailCount : undefined },
                  { id: 'culture', label: 'Social', icon: '🏮', alert: inboxCount > 0 ? inboxCount : undefined },
                  { id: 'system', label: 'Rewards', icon: '🎁', alert: claimableBounties + (dailyLoginStatus.claimedToday ? 0 : 1) + claimablePass || undefined },
                ];
                type MenuTile = {
                  key: string;
                  label: string;
                  sub?: string;
                  badge?: string;
                  badgeTone?: string;
                  icon: React.ReactNode;
                  onClick: () => void;
                };
                const tilesByCat: Record<typeof menuCategory, MenuTile[]> = {
                  adventure: [
                    ...(onOpenExplorerJournal
                      ? [{
                          key: 'journal',
                          label: "Explorer's Journal (J)",
                          sub: '24 Bosses & Hunts',
                          badge: `${player.discoveredBosses?.length ?? 1}/24`,
                          badgeTone: 'bg-rose-500/25 text-rose-200 border-rose-400/40',
                          icon: <BookOpen className="w-4 h-4 text-rose-400" />,
                          onClick: closeAnd(onOpenExplorerJournal),
                        }]
                      : []),
                    {
                      key: 'worldmap',
                      label: 'World Map (M)',
                      sub: 'Biomes & Pylons',
                      icon: <MapIcon className="w-4 h-4 text-emerald-400" />,
                      onClick: closeAnd(onOpenWorldMap),
                    },
                    {
                      key: 'skills',
                      label: 'Skills & Talents (K)',
                      sub: 'Class & Life Trees',
                      badge: unspentSkillPoints > 0 ? `${unspentSkillPoints} PT` : undefined,
                      badgeTone: 'bg-emerald-500/30 text-emerald-200 border-emerald-400/50',
                      icon: <Award className="w-4 h-4 text-amber-400" />,
                      onClick: closeAnd(onOpenSkills),
                    },
                    ...(onOpenPagodaTower
                      ? [{
                          key: 'tower',
                          label: 'Pagoda Tower (50F)',
                          sub: 'Endless Gauntlet',
                          badge: `F${player.highestTowerFloor ?? 0}`,
                          badgeTone: 'bg-purple-500/25 text-purple-200 border-purple-400/40',
                          icon: <Swords className="w-4 h-4 text-purple-400" />,
                          onClick: closeAnd(onOpenPagodaTower),
                        }]
                      : []),
                    ...(onOpenArena
                      ? [{
                          key: 'arena',
                          label: 'Kun Khmer 1v1 Ring',
                          sub: 'Ranked PvP Spar',
                          badge: `${player.pvpElo ?? 1200}`,
                          badgeTone: 'bg-red-500/25 text-red-200 border-red-400/40',
                          icon: <Swords className="w-4 h-4 text-red-400" />,
                          onClick: closeAnd(onOpenArena),
                        }]
                      : []),
                    ...(onOpenMuseum
                      ? [{
                          key: 'museum',
                          label: 'Angkor Relic Museum',
                          sub: 'Ancient Donations',
                          badge: `${(player.museumDonations ?? []).length}/12`,
                          badgeTone: 'bg-teal-500/25 text-teal-200 border-teal-400/40',
                          icon: <BookOpen className="w-4 h-4 text-teal-400" />,
                          onClick: closeAnd(onOpenMuseum),
                        }]
                      : []),
                    {
                      key: 'bestiary',
                      label: 'Bestiary & Boss Log',
                      sub: 'Loot & Lore Index',
                      icon: <BookOpen className="w-4 h-4 text-amber-300" />,
                      onClick: closeAnd(onOpenBestiary),
                    },
                    ...(onOpenTreasureMap
                      ? [{
                          key: 'treasure',
                          label: 'Torn Treasure Map',
                          sub: 'Buried Relics',
                          badge: player.activeTreasureMap ? 'ACTIVE' : undefined,
                          badgeTone: 'bg-amber-500/30 text-amber-200 border-amber-300/50',
                          icon: <MapIcon className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onOpenTreasureMap),
                        }]
                      : []),
                  ],
                  craft: [
                    ...(onOpenArtisanWorkshop
                      ? [{
                          key: 'artisan',
                          label: 'Khmer Artisan Workshops',
                          sub: 'Pottery · Loom · Churn',
                          badge: `${(player.ownedArtisanStations ?? []).length}/3`,
                          badgeTone: 'bg-orange-500/25 text-orange-200 border-orange-400/40',
                          icon: <Sparkles className="w-4 h-4 text-orange-400" />,
                          onClick: closeAnd(onOpenArtisanWorkshop),
                        }]
                      : []),
                    {
                      key: 'farm',
                      label: 'Farm & Livestock',
                      sub: 'Crops, Cows & Hens',
                      icon: <Sprout className="w-4 h-4 text-lime-400" />,
                      onClick: closeAnd(onOpenFarmModal),
                    },
                    {
                      key: 'reforge',
                      label: 'Reforge, Shimmer & ATM',
                      sub: 'Blacksmith & Bank',
                      icon: <Hammer className="w-4 h-4 text-amber-400" />,
                      onClick: closeAnd(onOpenReforge),
                    },
                    ...(onOpenAwakening
                      ? [{
                          key: 'awaken',
                          label: 'Awaken Weapon Forge',
                          sub: 'Mythic Ascensions',
                          badge: `${(player.awakenedWeapons ?? []).length}/5`,
                          badgeTone: 'bg-cyan-500/25 text-cyan-200 border-cyan-400/40',
                          icon: <Sparkles className="w-4 h-4 text-cyan-400" />,
                          onClick: closeAnd(onOpenAwakening),
                        }]
                      : []),
                    {
                      key: 'wardrobe',
                      label: 'Hair & Look Mirror',
                      sub: 'Appearance & Vanity',
                      icon: <Sparkles className="w-4 h-4 text-pink-400" />,
                      onClick: closeAnd(onOpenWardrobe),
                    },
                    ...(onOpenDyeStudio
                      ? [{
                          key: 'dye',
                          label: 'Outfit Dye Studio',
                          sub: 'Krama & Silk Tints',
                          icon: <span className="text-sm leading-none">🎨</span>,
                          onClick: closeAnd(onOpenDyeStudio),
                        }]
                      : []),
                    {
                      key: 'inventory',
                      label: 'Inventory (I / B)',
                      sub: 'Gear & Storage Bag',
                      icon: <Backpack className="w-4 h-4 text-emerald-400" />,
                      onClick: closeAnd(onOpenInventory),
                    },
                    ...(onOpenTukTukCart
                      ? [{
                          key: 'tuktukcart',
                          label: 'Tuk-Tuk Food Cart',
                          sub: 'Sell Hot Buffs',
                          icon: <Store className="w-4 h-4 text-orange-400" />,
                          onClick: closeAnd(onOpenTukTukCart),
                        }]
                      : []),
                  ],
                  trade: [
                    {
                      key: 'market',
                      label: 'Village Market',
                      sub: isVipActive ? '👑 0% VIP Tax' : '5% Market Tax',
                      icon: <Store className="w-4 h-4 text-amber-400" />,
                      onClick: closeAnd(onOpenMarket),
                    },
                    ...(onOpenFloatingMarket
                      ? [{
                          key: 'floating',
                          label: 'Floating River Market',
                          sub: 'Regional Cargo Trade',
                          badge: 'TRADE',
                          badgeTone: 'bg-teal-500/25 text-teal-200 border-teal-400/40',
                          icon: <Store className="w-4 h-4 text-teal-400" />,
                          onClick: closeAnd(onOpenFloatingMarket),
                        }]
                      : []),
                    ...(onOpenAuctionHouse
                      ? [{
                          key: 'auction',
                          label: 'Auction House',
                          sub: 'Rare+ Player Bids',
                          badge: 'BID',
                          badgeTone: 'bg-amber-500/25 text-amber-200 border-amber-400/40',
                          icon: <Sparkles className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onOpenAuctionHouse),
                        }]
                      : []),
                    ...(onStartDeliveryRun
                      ? [{
                          key: 'delivery',
                          label: 'Express Delivery Job',
                          sub: 'Timed Tuk-Tuk Run',
                          badge: '90s',
                          badgeTone: 'bg-orange-500/25 text-orange-200 border-orange-400/40',
                          icon: <Zap className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onStartDeliveryRun),
                        }]
                      : []),
                    ...(onOpenMailbox
                      ? [{
                          key: 'mailbox',
                          label: 'Mailbox & Trade Log',
                          sub: 'Auction Payouts',
                          badge: unclaimedMailCount > 0 ? `${unclaimedMailCount}` : undefined,
                          badgeTone: 'bg-rose-500 text-white border-rose-300',
                          icon: <Mail className="w-4 h-4 text-sky-400" />,
                          onClick: closeAnd(onOpenMailbox),
                        }]
                      : []),
                    {
                      key: 'diamonds',
                      label: 'Diamond Store & VIP',
                      sub: 'Mounts, Wings & Pass',
                      icon: <Gem className="w-4 h-4 text-sky-400" />,
                      onClick: closeAnd(onOpenDiamondStore),
                    },
                    ...(onOpenReliquary
                      ? [{
                          key: 'reliquary',
                          label: 'Mystery Reliquary',
                          sub: 'Ancient Loot Keys',
                          badge: `🗝️ ${player.reliquaryKeys ?? 0}`,
                          badgeTone: 'bg-amber-500/25 text-amber-200 border-amber-400/40',
                          icon: <Gem className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onOpenReliquary),
                        }]
                      : []),
                  ],
                  culture: [
                    {
                      key: 'friends',
                      label: 'Friends & Inbox',
                      sub: 'Co-op & Whispers',
                      badge: inboxCount > 0 ? `${inboxCount}` : undefined,
                      badgeTone: 'bg-rose-500 text-white border-rose-300',
                      icon: <Users className="w-4 h-4 text-sky-400" />,
                      onClick: closeAnd(onOpenFriends),
                    },
                    ...(onOpenKrom
                      ? [{
                          key: 'krom',
                          label: 'Krom (Guild / Clan)',
                          sub: player.kromTag ? `[${player.kromTag}] Hall` : 'Join or Create',
                          icon: <Crown className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onOpenKrom),
                        }]
                      : []),
                    ...(onOpenKromWar
                      ? [{
                          key: 'kromwar',
                          label: 'Krom Territory Wars',
                          sub: 'Weekly Map Control',
                          icon: <Swords className="w-4 h-4 text-rose-400" />,
                          onClick: closeAnd(onOpenKromWar),
                        }]
                      : []),
                    ...(onOpenSbekThom
                      ? [{
                          key: 'sbekthom',
                          label: 'Sbek Thom & Reamker',
                          sub: 'Shadow Puppet Lore',
                          badge: `${Math.min(5, player.reamkerQuestStep ?? 0)}/5`,
                          badgeTone: 'bg-orange-500/25 text-orange-200 border-orange-400/40',
                          icon: <Sparkles className="w-4 h-4 text-orange-400" />,
                          onClick: closeAnd(onOpenSbekThom),
                        }]
                      : []),
                    ...(onOpenFolkGames
                      ? [{
                          key: 'folkgames',
                          label: 'Folk Games Courtyard',
                          sub: 'Angkunh · K’aom · Prot',
                          icon: <span className="text-sm leading-none">🏮</span>,
                          onClick: closeAnd(onOpenFolkGames),
                        }]
                      : []),
                    {
                      key: 'club',
                      label: 'Club: Bay Khom & Cards',
                      sub: 'Tien Len · Ouk Chess',
                      icon: <Sparkles className="w-4 h-4 text-fuchsia-400" />,
                      onClick: closeAnd(onOpenClubGames),
                    },
                    ...(onOpenKiteWorkshop
                      ? [{
                          key: 'kite',
                          label: 'Khleng Ek Kites',
                          sub: 'Craft & Glide Sky',
                          icon: <span className="text-sm leading-none">🪁</span>,
                          onClick: closeAnd(onOpenKiteWorkshop),
                        }]
                      : []),
                    ...(onOpenInstrumentJam
                      ? [{
                          key: 'music',
                          label: 'Play Khmer Music',
                          sub: '5 Live Instruments',
                          icon: <Sparkles className="w-4 h-4 text-amber-300" />,
                          onClick: closeAnd(onOpenInstrumentJam),
                        }]
                      : []),
                    ...(onOpenPetEvolution
                      ? [{
                          key: 'petevo',
                          label: 'Pet Evolution',
                          sub: 'Feed & 3-Stage Grow',
                          icon: <Sparkles className="w-4 h-4 text-sky-400" />,
                          onClick: closeAnd(onOpenPetEvolution),
                        }]
                      : []),
                    ...(onOpenPetRace
                      ? [{
                          key: 'petrace',
                          label: 'Pet Racing Arena',
                          sub: '6-Lane Derby',
                          icon: <Crown className="w-4 h-4 text-emerald-400" />,
                          onClick: closeAnd(onOpenPetRace),
                        }]
                      : []),
                    ...(onOpenPartyHost
                      ? [{
                          key: 'party',
                          label: 'Host Village Party',
                          sub: 'Fireworks & Feast',
                          icon: <Gift className="w-4 h-4 text-rose-400" />,
                          onClick: closeAnd(onOpenPartyHost),
                        }]
                      : []),
                    ...(onOpenFestival
                      ? [{
                          key: 'festival',
                          label: 'Khmer Festivals',
                          sub: 'Seasonal Events',
                          icon: <Sparkles className="w-4 h-4 text-sky-300" />,
                          onClick: closeAnd(onOpenFestival),
                        }]
                      : []),
                    ...(onOpenRunway
                      ? [{
                          key: 'runway',
                          label: 'Fashion Runway',
                          sub: 'Weekly Style Contest',
                          icon: <Crown className="w-4 h-4 text-pink-400" />,
                          onClick: closeAnd(onOpenRunway),
                        }]
                      : []),
                    ...(onOpenBond
                      ? [{
                          key: 'bond',
                          label: 'Lotus Bond Ring',
                          sub: player.bondPartner?.status === 'accepted' ? '💖 Bonded' : 'Partner Pact',
                          icon: <Heart className="w-4 h-4 text-rose-400" />,
                          onClick: closeAnd(onOpenBond),
                        }]
                      : []),
                    ...(onOpenScryingMirror
                      ? [{
                          key: 'scry',
                          label: 'Scrying Mirror',
                          sub: 'Village Cheer',
                          icon: <Globe2 className="w-4 h-4 text-cyan-400" />,
                          onClick: closeAnd(onOpenScryingMirror),
                        }]
                      : []),
                  ],
                  system: [
                    {
                      key: 'profile',
                      label: 'Profile Card',
                      sub: '5 Life Stats & Title',
                      icon: <User className="w-4 h-4 text-amber-300" />,
                      onClick: closeAnd(onOpenProfile),
                    },
                    ...(onOpenDailyLogin
                      ? [{
                          key: 'daily',
                          label: 'Daily Rewards (7-Day)',
                          sub: 'Login Streak Chests',
                          badge: !dailyLoginStatus.claimedToday ? `DAY ${dailyLoginStatus.nextClaimDay}` : '✓',
                          badgeTone: !dailyLoginStatus.claimedToday
                            ? 'bg-rose-500 text-white border-rose-300'
                            : 'bg-emerald-500/25 text-emerald-200 border-emerald-400/40',
                          icon: <Sparkles className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onOpenDailyLogin),
                        }]
                      : []),
                    ...(onOpenBounties
                      ? [{
                          key: 'bounties',
                          label: 'Bounties Board',
                          sub: 'Daily & Weekly Quests',
                          badge: claimableBounties > 0 ? `${claimableBounties} READY` : undefined,
                          badgeTone: 'bg-emerald-500 text-slate-950 border-emerald-200',
                          icon: <ClipboardList className="w-4 h-4 text-amber-300" />,
                          onClick: closeAnd(onOpenBounties),
                        }]
                      : []),
                    ...(onOpenSeasonPass
                      ? [{
                          key: 'pass',
                          label: `Season Pass (T${seasonPassInfo.tier}/20)`,
                          sub: 'Tier Rewards',
                          badge: claimablePass > 0 ? `${claimablePass}` : undefined,
                          badgeTone: 'bg-emerald-500 text-slate-950 border-emerald-200',
                          icon: <Crown className="w-4 h-4 text-purple-400" />,
                          onClick: closeAnd(onOpenSeasonPass),
                        }]
                      : []),
                    ...(onOpenAchievements
                      ? [{
                          key: 'achievements',
                          label: 'Achievements',
                          sub: 'Badges & Titles',
                          badge: `${(player.unlockedAchievements ?? []).length}/${ACHIEVEMENT_LIST.length}`,
                          badgeTone: 'bg-amber-500/20 text-amber-200 border-amber-400/35',
                          icon: <Award className="w-4 h-4 text-amber-400" />,
                          onClick: closeAnd(onOpenAchievements),
                        }]
                      : []),
                    ...(onOpenPromo
                      ? [{
                          key: 'promo',
                          label: 'Gift Codes & Invite',
                          sub: 'Redeem Free Rewards',
                          badge: 'FREE',
                          badgeTone: 'bg-rose-500/25 text-rose-200 border-rose-400/40',
                          icon: <Gift className="w-4 h-4 text-rose-400" />,
                          onClick: closeAnd(onOpenPromo),
                        }]
                      : []),
                    {
                      key: 'settings',
                      label: 'HUD, Audio & Settings',
                      sub: 'Scale · Compact · BGM',
                      icon: audioSettings.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />,
                      onClick: closeAnd(() => setSettingsModalOpen(true)),
                    },
                    {
                      key: 'account',
                      label: authUsername ? `Account (${authUsername})` : 'Login / Cloud Save',
                      sub: authUsername ? (saveStatus === 'saving' ? 'Saving...' : '☁ Cloud Synced') : 'Sync Progress',
                      icon: authUsername ? <Cloud className="w-4 h-4 text-emerald-400" /> : <LogIn className="w-4 h-4 text-amber-300" />,
                      onClick: closeAnd(onOpenAuth),
                    },
                    {
                      key: 'city',
                      label: `City Server (${cityLabel})`,
                      sub: 'Switch Region',
                      icon: <Globe2 className="w-4 h-4 text-sky-400" />,
                      onClick: closeAnd(onOpenServerCity),
                    },
                    ...(onOpenPatchNotes
                      ? [{
                          key: 'notes',
                          label: 'Patch Notes',
                          sub: 'Latest Updates',
                          icon: <BookOpen className="w-4 h-4 text-amber-300" />,
                          onClick: closeAnd(onOpenPatchNotes),
                        }]
                      : []),
                    ...(onOpenFeedback
                      ? [{
                          key: 'feedback',
                          label: 'Feedback & Bug Report',
                          sub: 'Send to GM Team',
                          icon: <Sparkles className="w-4 h-4 text-rose-400" />,
                          onClick: closeAnd(onOpenFeedback),
                        }]
                      : []),
                    {
                      key: 'balance',
                      label: 'Balance Math Test',
                      sub: 'Live Combat Formulas',
                      icon: <Swords className="w-4 h-4 text-purple-400" />,
                      onClick: closeAnd(() => setBalanceModalOpen(true)),
                    },
                  ],
                };

                const activeTiles = tilesByCat[menuCategory];
                return (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="absolute right-0 top-10 w-[min(94vw,430px)] angkor-glass-solid rounded-2xl overflow-hidden z-50"
                  >
                    <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#f7dc84] to-transparent" />
                    <div className="px-3 py-2 flex items-center justify-between border-b border-[#d4af37]/25 bg-[#120d0a]/80">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-display font-bold text-xs text-[#f7dc84] truncate">
                          ✦ ភូមិខ្ញុំ · {player.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-[#d4af37]/20 border border-[#d4af37]/40 text-[9px] font-mono text-[#f7dc84] angkor-tabular">
                          Lv.{player.level}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMenuDropdownOpen(false)}
                        className="px-2 py-0.5 rounded-lg bg-[#2a2019] hover:bg-rose-600 text-amber-100 hover:text-white text-[10px] font-bold cursor-pointer transition"
                      >
                        ✕
                      </button>
                    </div>

                    {/* 5 Category Tabs */}
                    <div className="grid grid-cols-5 gap-1 p-1.5 bg-[#110c09]/75 border-b border-[#d4af37]/20">
                      {tabs.map((t) => {
                        const active = menuCategory === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => {
                              soundManager.playSfx('click');
                              setMenuCategory(t.id);
                            }}
                            className={`relative py-1.5 px-1 rounded-xl font-display font-bold text-[10px] flex flex-col items-center gap-0.5 transition cursor-pointer active:scale-95 ${
                              active
                                ? 'bg-gradient-to-b from-[#d4af37]/30 to-[#d4af37]/10 text-[#f7dc84] border border-[#d4af37]/65 shadow-inner'
                                : 'text-amber-100/60 hover:text-amber-100 hover:bg-[#241b15] border border-transparent'
                            }`}
                          >
                            <span className="text-sm leading-none">{t.icon}</span>
                            <span className="truncate max-w-full">{t.label}</span>
                            {t.alert && t.alert > 0 && (
                              <span className="absolute -top-1 -right-0.5 min-w-3.5 h-3.5 px-1 rounded-full bg-rose-500 text-white text-[8px] font-black flex items-center justify-center">
                                {t.alert > 9 ? '9+' : t.alert}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    {/* 2-Column Visual Command Grid */}
                    <div className="p-2 max-h-[54vh] overflow-y-auto overscroll-contain grid grid-cols-2 gap-1.5">
                      {activeTiles.map((tile) => (
                        <button
                          key={tile.key}
                          type="button"
                          onClick={tile.onClick}
                          className="p-2 rounded-xl bg-[#221914]/80 hover:bg-[#2f231c] border border-[#d4af37]/20 hover:border-[#d4af37]/65 text-left flex items-center gap-2 transition duration-150 active:scale-95 cursor-pointer"
                        >
                          <div className="w-7 h-7 rounded-lg bg-[#120d0a] border border-[#d4af37]/30 flex items-center justify-center shrink-0">
                            {tile.icon}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-display font-bold text-[11px] text-amber-50 truncate">
                                {tile.label}
                              </span>
                              {tile.badge && (
                                <span
                                  className={`px-1 py-0.2 rounded text-[8px] font-mono font-bold border shrink-0 angkor-tabular ${
                                    tile.badgeTone ?? 'bg-[#2a2019] text-[#f7dc84] border-[#d4af37]/40'
                                  }`}
                                >
                                  {tile.badge}
                                </span>
                              )}
                            </div>
                            {tile.sub && (
                              <div className="text-[9px] text-amber-100/55 truncate">{tile.sub}</div>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Row 3: Circular Minimap Radar + Map Name, Weather & Exploration % */}
            <div className="absolute right-0 top-[62px] sm:static pointer-events-auto">
              <MinimapRadar
                player={player}
                zone={zone}
                seasonSnap={seasonSnap}
                compact={compactHud}
                onOpenWorldMap={onOpenWorldMap}
                onOpenSettings={() => setSettingsModalOpen(true)}
              />
            </div>
          </div>
        </div>

        {/* Mobile/Tablet Contextual Strip (left-aligned clear of right-corner 84px Minimap Radar) */}
        <div className="flex lg:hidden justify-start max-w-[calc(100%-106px)] sm:max-w-full sm:justify-center">
          {contextualLiveStrip}
        </div>

        {/* FARM QUICK SEED, FERTILIZER & FAST-FORWARD BAR */}
        {zone === 'farm' && (
          <div className="flex justify-center w-full">
            <div className="pointer-events-auto angkor-hud-bar px-3 py-1.5 rounded-2xl flex flex-wrap items-center justify-center gap-1.5 text-[11px] font-display font-bold max-w-full">
              {ROW_CROP_LIST.map((crop) => {
                const qty = countItem(crop.seedItemId);
                const active = farmToolMode === 'smart' && selectedCropId === crop.id;
                return (
                  <button
                    key={crop.id}
                    type="button"
                    onClick={() => onSelectFarmSeed(crop.id, 'smart')}
                    className={`px-2 py-0.5 rounded-lg border flex items-center gap-1 transition cursor-pointer ${
                      active
                        ? 'bg-emerald-500/30 text-emerald-100 border-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.35)]'
                        : 'bg-slate-800/80 text-slate-200 border-slate-600/50 hover:border-amber-400/50'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: crop.stageColors[3] }} />
                    <span>{crop.name.split(' ')[0]}</span>
                    <span className="font-mono text-amber-300">×{qty}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() =>
                  onSelectFarmSeed(selectedCropId, farmToolMode === 'fertilize' ? 'smart' : 'fertilize')
                }
                className={`px-2 py-0.5 rounded-lg border transition cursor-pointer ${
                  farmToolMode === 'fertilize'
                    ? 'bg-amber-400 text-slate-950 border-yellow-200 ring-2 ring-yellow-300/60'
                    : 'bg-slate-800/80 text-amber-200 border-amber-400/40'
                }`}
              >
                ★ Fert ×{countItem('fertilizer')}
              </button>

              <button
                type="button"
                onClick={() =>
                  onSelectFarmSeed(selectedCropId, farmToolMode === 'infuse' ? 'smart' : 'infuse')
                }
                title="Infuse Spirit: Click planted Phka Rumduol, Pink Lotus, or Kampot Pepper to mutate into a Spirit-Infused Crop!"
                className={`px-2 py-0.5 rounded-lg border transition cursor-pointer ${
                  farmToolMode === 'infuse'
                    ? 'bg-cyan-500 text-slate-950 border-cyan-200 ring-2 ring-cyan-300/60'
                    : 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40 hover:bg-cyan-500/30'
                }`}
              >
                ✨ Infuse Spirit ×{countItem('essence_slime') + countItem('essence_stone') + countItem('essence_naga')}
              </button>

              <button
                type="button"
                onClick={onOpenFarmModal}
                className="px-2.5 py-0.5 rounded-lg bg-amber-500/25 hover:bg-amber-500/40 text-amber-200 border border-amber-400/50 flex items-center gap-1 cursor-pointer"
              >
                <Sprout className="w-3 h-3" /> Stall / Artisan
              </button>

              <button
                type="button"
                onClick={onFastForwardFarm}
                className="px-2 py-0.5 rounded-lg bg-sky-500/25 hover:bg-sky-500/40 text-sky-200 border border-sky-400/50 flex items-center gap-1 cursor-pointer"
                title="Dev Boost: Fast-forward all farm & artisan timers by 60s"
              >
                <FastForward className="w-3 h-3" /> +60s
              </button>
            </div>
          </div>
        )}

        {/* DUNGEON / WORLD BOSS / PAGODA TOWER BOSS HEALTH BAR, SIGNATURE SKILL [Q] RING & MYTHIC GAUGES */}
        {(zone === 'dungeon' || zone === 'world_boss' || zone === 'tower') && (
          <div className="flex flex-col items-center gap-1.5 w-full">
            {/* Sleek Top-Center Boss Health Bar (+ Boss Rush Speedrun Timer + World Boss Shared Server HP) */}
            {(zone === 'dungeon' || zone === 'world_boss') && bossHud && (bossHud.active || bossHud.bossRush?.active) && (
              <div className="pointer-events-auto w-[min(94vw,540px)] bg-slate-950/92 border-2 border-amber-500/80 rounded-2xl px-3 py-1.5 shadow-xl space-y-1">
                {/* Mythic Boss Rush Live Speedrun Banner */}
                {bossHud.bossRush?.active && (
                  <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold pb-1 border-b border-amber-500/30">
                    <div className="flex items-center gap-1.5 text-amber-300">
                      <Zap className="w-3.5 h-3.5 text-yellow-400" />
                      <span>
                        MYTHIC BOSS RUSH · STAGE {bossHud.bossRush.stageIndex + 1} / {bossHud.bossRush.totalStages}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {bossHud.bossRush.breatherSec > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white animate-pulse">
                          ✨ FULL HEAL · NEXT IN {bossHud.bossRush.breatherSec}s
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/60 text-yellow-300 font-mono">
                        <Timer className="w-3 h-3" />
                        {`${String(Math.floor(bossHud.bossRush.elapsedMs / 60000)).padStart(2, '0')}:${String(
                          Math.floor((bossHud.bossRush.elapsedMs % 60000) / 1000)
                        ).padStart(2, '0')}.${Math.floor((bossHud.bossRush.elapsedMs % 1000) / 100)}`}
                      </span>
                    </div>
                  </div>
                )}

                {bossHud.active && (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-display font-bold">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-amber-300 truncate">
                          {bossHud.khmerName} · {bossHud.englishName}
                        </span>
                        <span
                          className={`px-1.5 py-0.2 rounded text-[9px] uppercase shrink-0 ${
                            bossHud.phase === 3
                              ? 'bg-rose-700 text-yellow-200 animate-pulse border border-yellow-400/60'
                              : bossHud.phase === 2
                                ? 'bg-red-600 text-white animate-pulse'
                                : 'bg-amber-700 text-amber-100'
                          }`}
                        >
                          {bossHud.phase === 3
                            ? 'P3 SOVEREIGN WRATH'
                            : bossHud.phase === 2
                              ? bossHud.bossId === 'krong_reap'
                                ? 'P2 MASK RITUAL'
                                : bossHud.duoStatus?.overdriveName
                                  ? `STORM OVERDRIVE (${bossHud.duoStatus.overdriveName})`
                                  : 'P2 ENRAGED'
                              : 'P1'}
                        </span>
                        <span className="px-1.5 py-0.2 rounded bg-purple-800 text-purple-100 text-[9px] uppercase shrink-0">
                          {bossHud.difficulty}
                        </span>
                        {(bossHud.partySize ?? 1) > 1 && (
                          <span className="px-1.5 py-0.2 rounded bg-emerald-700 text-white text-[9px] uppercase shrink-0">
                            {zone === 'world_boss'
                              ? `RAID ${bossHud.partySize}/20`
                              : `CO-OP ${bossHud.partySize}/4`}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 text-amber-100">
                        {bossHud.bossId === 'sdech_kongkaeb' && bossHud.damageTakenThisFight === 0 && (
                          <span className="px-1.5 py-0.2 rounded bg-yellow-400 text-amber-950 text-[9px] font-bold">
                            ★ NO-HIT
                          </span>
                        )}
                        <span className="font-mono text-[10px]">
                          {bossHud.hp.toLocaleString()} / {bossHud.maxHp.toLocaleString()} (
                          {Math.ceil((bossHud.hp / Math.max(1, bossHud.maxHp)) * 100)}%)
                        </span>
                      </div>
                    </div>

                    <div className="w-full h-3 rounded-full bg-slate-800 border border-amber-500/40 overflow-hidden relative">
                      <div
                        className={`h-full transition-all duration-150 ${
                          bossHud.phase === 3
                            ? 'bg-gradient-to-r from-rose-900 via-red-600 to-yellow-400'
                            : bossHud.phase === 2
                              ? 'bg-gradient-to-r from-red-700 via-orange-500 to-yellow-400'
                              : 'bg-gradient-to-r from-rose-700 via-red-500 to-amber-500'
                        }`}
                        style={{
                          width: `${Math.max(0, Math.min(100, (bossHud.hp / Math.max(1, bossHud.maxHp)) * 100))}%`,
                        }}
                      />
                      {bossHud.bossId === 'krong_reap' ? (
                        <>
                          {/* 65% Phase 2 & 30% Phase 3 Threshold Markers */}
                          <div className="absolute top-0 bottom-0 left-[30%] w-0.5 bg-rose-200/80" />
                          <div className="absolute top-0 bottom-0 left-[65%] w-0.5 bg-amber-200/80" />
                        </>
                      ) : (
                        <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-amber-200/70" />
                      )}
                    </div>

                    {/* World Boss Shared Raid Participation & Top 3 Damage Strip */}
                    {zone === 'world_boss' && bossHud.stageLabel && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px] font-display font-bold text-cyan-200">
                        <span>{bossHud.stageLabel}</span>
                        {worldBossSnap.topDamagers.length > 0 && (
                          <span className="text-amber-300 truncate">
                            🏆 Top:{' '}
                            {worldBossSnap.topDamagers
                              .slice(0, 3)
                              .map((r) => `#${r.rank} ${r.name} (${r.damagePct}%)`)
                              .join(' · ')}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Duo Boss Dual Sub-Bars: Ream Eyso & Moni Mekhala */}
                    {bossHud.duoStatus && (
                      <div className="grid grid-cols-2 gap-2 pt-0.5 text-[9px] font-display font-bold">
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-amber-300">
                            <span>⚡ Ream Eyso</span>
                            <span className="font-mono">
                              {bossHud.duoStatus.eysoHp.toLocaleString()} / {bossHud.duoStatus.eysoMaxHp.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-amber-600 to-yellow-300 transition-all duration-150"
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(100, (bossHud.duoStatus.eysoHp / Math.max(1, bossHud.duoStatus.eysoMaxHp)) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex justify-between text-cyan-300">
                            <span>✨ Moni Mekhala</span>
                            <span className="font-mono">
                              {bossHud.duoStatus.mekhalaHp.toLocaleString()} / {bossHud.duoStatus.mekhalaMaxHp.toLocaleString()}
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all duration-150"
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    (bossHud.duoStatus.mekhalaHp / Math.max(1, bossHud.duoStatus.mekhalaMaxHp)) * 100
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Class Meter + Mythic Focus / Fury Gauges */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <div className="pointer-events-auto angkor-hud-bar px-3 py-1 rounded-full flex items-center gap-2.5 text-[11px] font-display font-bold">
                <span
                  className="px-2 py-0.5 rounded-full text-amber-50 border border-white/20"
                  style={{ backgroundColor: activeClassDef.badgeBg }}
                >
                  {activeClassDef.khmerName} · {player.weapon.name}
                </span>

                {player.activeClass === 'shadow' && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-purple-300">Stealth</span>
                    <div className="w-20 h-2.5 rounded-full bg-slate-900 border border-purple-400/50 overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          classMeter.stealthPct >= 100
                            ? 'bg-gradient-to-r from-purple-500 via-fuchsia-300 to-purple-500 animate-pulse'
                            : 'bg-purple-500'
                        }`}
                        style={{ width: `${classMeter.stealthPct}%` }}
                      />
                    </div>
                    <span className={classMeter.stealthPct >= 100 ? 'text-fuchsia-300 animate-pulse' : 'text-slate-300'}>
                      {classMeter.stealthPct >= 100 ? 'READY!' : `${classMeter.stealthPct}%`}
                    </span>
                  </div>
                )}

                {player.activeClass === 'mystic' && (
                  <span className="text-amber-300">
                    Yant: {'✦'.repeat(classMeter.yantStacks)}
                    {'✧'.repeat(Math.max(0, 3 - classMeter.yantStacks))}
                  </span>
                )}

                {player.activeClass === 'lbokator' && (
                  <span className="text-orange-300">Stance: {stanceLabel}</span>
                )}

                {player.activeClass === 'tamer' && (
                  <span className="text-emerald-300">Spirit Pact</span>
                )}

                {player.activeClass === 'archer' && (
                  <span className="text-emerald-300">Quiver · Shift = Backflip</span>
                )}
              </div>

              {/* Signature Active Skill [R] Cooldown Ring Button (All 5 Khmer Classes) */}
              {(() => {
                const sigDef = KHMER_SIGNATURE_SKILLS[player.activeClass];
                const readyAt =
                  sigSkillState && sigSkillState.classId === player.activeClass
                    ? sigSkillState.readyAt
                    : 0;
                const cdMs = sigDef.cooldownMs;
                const remMs = Math.max(0, readyAt - now);
                const ready = remMs <= 0;
                const pct = ready ? 1 : Math.max(0, 1 - remMs / cdMs);
                const radius = 14;
                const circ = 2 * Math.PI * radius;
                return (
                  <button
                    type="button"
                    onClick={() => EventBus.emit('input:signatureSkill')}
                    title={`${sigDef.name} (${sigDef.khmerName}) [R]`}
                    className={`pointer-events-auto flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full border-2 shadow-lg transition cursor-pointer ${
                      ready
                        ? 'bg-gradient-to-r from-amber-900 via-purple-950 to-amber-900 text-amber-100 border-yellow-400 shadow-[0_0_16px_rgba(250,204,21,0.55)] hover:scale-[1.03]'
                        : 'bg-slate-900/90 text-slate-300 border-slate-600'
                    }`}
                  >
                    <span className="relative w-8 h-8 flex items-center justify-center shrink-0">
                      <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                        <circle
                          cx="18"
                          cy="18"
                          r={radius}
                          fill="rgba(15,23,42,0.85)"
                          stroke="rgba(148,163,184,0.3)"
                          strokeWidth="3"
                        />
                        <circle
                          cx="18"
                          cy="18"
                          r={radius}
                          fill="none"
                          stroke={ready ? '#fde047' : sigDef.accentColor}
                          strokeWidth="3"
                          strokeDasharray={circ}
                          strokeDashoffset={circ * (1 - pct)}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span className="absolute text-sm leading-none">{sigDef.icon}</span>
                    </span>
                    <span className="text-left leading-tight">
                      <span className="block font-display font-bold text-[10px] text-yellow-200">
                        {sigDef.name} [R]
                      </span>
                      <span className="block font-mono text-[9px] text-amber-200/90">
                        {ready ? '✨ READY!' : `${(remMs / 1000).toFixed(1)}s CD`}
                      </span>
                    </span>
                  </button>
                );
              })()}

              {/* Mythic Focus & Fury Gauges */}
              {bossHud && bossHud.difficulty === 'mythic' && (
                <div className="pointer-events-auto bg-slate-950/90 border-2 border-purple-500/80 rounded-full px-2.5 py-1 flex items-center gap-2 text-[10px] font-display font-bold text-white shadow">
                  <button
                    type="button"
                    disabled={!bossHud.focusActive && bossHud.focusPct < 100}
                    onClick={() => EventBus.emit('input:focus')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full border transition ${
                      bossHud.focusActive
                        ? 'bg-cyan-400 text-slate-950 border-white animate-pulse'
                        : bossHud.focusPct >= 100
                        ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 border-cyan-200 animate-pulse cursor-pointer'
                        : 'bg-slate-800 text-cyan-200 border-cyan-700/50'
                    }`}
                    title="Focus (Adrenaline) [F]: +120% Damage for 5s! Resets on taking a hit."
                  >
                    <span>FOCUS [F]</span>
                    <span className="font-mono">{bossHud.focusActive ? 'ACTIVE!' : `${bossHud.focusPct}%`}</span>
                  </button>

                  <button
                    type="button"
                    disabled={!bossHud.furyActive && bossHud.furyPct < 100}
                    onClick={() => EventBus.emit('input:fury')}
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-full border transition ${
                      bossHud.furyActive
                        ? 'bg-red-500 text-white border-yellow-300 animate-pulse'
                        : bossHud.furyPct >= 100
                        ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-200 animate-pulse cursor-pointer'
                        : 'bg-slate-800 text-rose-200 border-rose-700/50'
                    }`}
                    title="Fury (Rage) [R]: +40% Attack Speed & +25% Crit for 7s!"
                  >
                    <span>FURY [R]</span>
                    <span className="font-mono">{bossHud.furyActive ? 'ACTIVE!' : `${bossHud.furyPct}%`}</span>
                  </button>

                  {bossHud.defenseCracked && (
                    <span className="px-1.5 py-0.5 rounded-full bg-orange-600 text-white text-[9px] animate-pulse">
                      DEF CRACKED
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Update 1.9 — Optional Live FPS & VFX Monitor Pill (Toggle in MENU -> Settings) */}
      {fpsSnap.showFps && (
        <div
          className="pointer-events-none fixed right-2.5 bottom-3 z-30 px-2.5 py-1 rounded-xl bg-slate-950/88 border border-amber-400/60 text-[10px] font-mono font-bold text-amber-100 shadow-lg flex items-center gap-2"
          style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom, 0.75rem))' }}
        >
          <span
            className={
              fpsSnap.fps >= 50
                ? 'text-emerald-400'
                : fpsSnap.fps >= 38
                  ? 'text-amber-300'
                  : 'text-rose-400'
            }
          >
            {fpsSnap.fps} FPS
          </span>
          <span className="text-amber-300/60">|</span>
          <span className="uppercase text-[9px] text-sky-300">
            VFX: {fpsSnap.quality}
          </span>
        </div>
      )}

      {/* UPDATE 3.8 — SLEEK BOTTOM-CENTER 6-SLOT ACTION HOTBAR & 3 SKILL/MOBILITY COOLDOWN ORBS */}
      <ActionHotbar
        player={player}
        zone={zone}
        now={now}
        touchUiEnabled={touchUiEnabled}
        compact={compactHud}
        sigSkillState={sigSkillState}
        onEatQuickSlot={onEatQuickSlot}
        onOpenInventory={onOpenInventory}
        onOpenWorldMap={onOpenWorldMap}
        onOpenArtisanWorkshop={onOpenArtisanWorkshop}
        onToggleMount={onToggleMount}
        onOpenEmoteWheel={onOpenEmoteWheel}
      />

      {/* Balance Formula Tester Modal */}
      <NativeDialog
        open={balanceModalOpen}
        onClose={() => setBalanceModalOpen(false)}
        title="@shared/balanceFormulas Live Test"
        subtitle="Exact formulas from docs/GDD_SYSTEMS_SKILLS_AND_BALANCE.md"
        maxWidthClass="w-[min(92vw,470px)]"
      >
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-1">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setPreviewDiff(d)}
                className={`px-2 py-0.5 rounded-lg uppercase text-[10px] font-bold border ${
                  previewDiff === d
                    ? 'bg-amber-800 text-amber-50 border-amber-950'
                    : 'bg-amber-50 text-amber-900 border-amber-900/30'
                }`}
              >
                {d}
              </button>
            ))}
            <span className="ml-auto text-[11px] font-semibold text-amber-900">Party:</span>
            {[1, 2, 3, 4].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPreviewParty(p)}
                className={`w-6 h-6 rounded-lg font-bold text-[11px] border ${
                  previewParty === p
                    ? 'bg-purple-700 text-white border-purple-950'
                    : 'bg-amber-50 text-amber-900 border-amber-900/30'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-700/30 text-[10px] text-emerald-950 space-y-0.5">
            <div className="font-display font-bold uppercase text-emerald-900">
              Live Village → Dungeon Stat Bridge
            </div>
            <div>
              Healthy ({player.lifeStats.healthy}) → <strong>+{Math.round(bridge.healthyHpBonusPct * 100)}% Max HP</strong> (Effective {effectiveMaxHp} HP) · Happy ({player.lifeStats.happy}) → <strong>+{Math.round(bridge.happyCritBonus * 100)}% Crit</strong>
            </div>
            <div>
              {SKILL_DEFINITIONS[bridge.activeClassSkillId].name} Lv.{bridge.activeClassSkillLevel} →{' '}
              <strong>+{Math.round(bridge.classSkillDamagePct * 1000) / 10}% Dmg</strong> · Snack ATK:{' '}
              <strong>+{Math.round(bridge.snackAttackPct * 100)}%</strong> · Speed:{' '}
              <strong>+{Math.round(bridge.moveSpeedBonusPct * 100)}%</strong> · Crit:{' '}
              <strong>{Math.round(bridge.effectiveCritChance * 100)}%</strong> ({bridge.critMultiplier}×)
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-900/25">
              <div className="text-amber-800/80">Expected Swing / Crit</div>
              <div className="font-bold text-amber-950">
                {sampleHit.finalDamage} dmg / <span className="text-orange-700">{sampleCrit.finalDamage} CRIT</span>
              </div>
            </div>
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-900/25">
              <div className="text-amber-800/80">Effective DR (25% Raw)</div>
              <div className="font-bold text-emerald-800">{sampleEffectiveDr}% Diminishing</div>
            </div>
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-900/25">
              <div className="text-amber-800/80">Boss Hit Taken (24 ATK)</div>
              <div className="font-bold text-rose-700">
                -{sampleDamageTaken} HP ({previewDiff})
              </div>
            </div>
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-900/25">
              <div className="text-amber-800/80">Co-op Boss HP (4,500 base)</div>
              <div className="font-bold text-purple-800">{sampleCoopBossHp.toLocaleString()} HP</div>
            </div>
          </div>

          {lastHit && (
            <div className="text-[11px] text-amber-950 pt-1.5 border-t border-amber-900/20">
              Last Hit: <strong>{lastHit.finalDamage}</strong>
              {lastHit.isCrit ? ' (CRIT 1.75×)' : ''} · raw {lastHit.rawDamage} · variance ×{lastHit.varianceMultiplier}
            </div>
          )}
        </div>
      </NativeDialog>

      {/* Audio, HUD Customization & 4-Season Weather Settings Modal */}
      <NativeDialog
        open={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        title="HUD, Audio & 4-Season Atmosphere Settings"
        subtitle={`${seasonSnap.season.icon} ${seasonSnap.season.name} (${seasonSnap.season.khmerName}) · Day ${seasonSnap.dayOfSeason}/14 · ${seasonSnap.periodIcon} ${seasonSnap.timeText}`}
        maxWidthClass="w-[min(94vw,490px)]"
      >
        <div className="space-y-3.5 text-xs">
          {/* Update 3.8: HUD Scale (85% / 100% / 115%) & Compact HUD Customization */}
          <div className="p-3 rounded-xl bg-[#16110e] text-[#faf5e8] border border-[#d4af37]/50 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-display font-bold text-[#f7dc84]">
                  ✨ Angkor Glass HUD Customization
                </div>
                <div className="text-[10px] text-amber-100/70">
                  Adjust interface scale or enable Compact HUD for maximum canvas visibility.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  toggleCompactHud();
                }}
                className={`px-2.5 py-1 rounded-lg font-display font-bold text-[10px] border transition active:scale-95 cursor-pointer shrink-0 ${
                  compactHud
                    ? 'bg-[#d4af37] text-[#16110e] border-[#f7dc84]'
                    : 'bg-[#2a2019] text-amber-100 border-[#d4af37]/40 hover:border-[#f7dc84]'
                }`}
              >
                {compactHud ? 'Compact HUD: ON' : 'Compact HUD: OFF'}
              </button>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-100">HUD Scale:</span>
              <div className="flex items-center gap-1.5">
                {([0.85, 1, 1.15] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      updateHudScale(sc);
                    }}
                    className={`px-2.5 py-1 rounded-lg font-mono font-bold text-[11px] border transition active:scale-95 cursor-pointer ${
                      hudScale === sc
                        ? 'bg-[#d4af37] text-[#16110e] border-[#f7dc84]'
                        : 'bg-[#2a2019] text-amber-100/85 border-[#d4af37]/35 hover:border-[#f7dc84]'
                    }`}
                  >
                    {Math.round(sc * 100)}%
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audio Mixer (Update 1.9 Khmer 4-Track Dynamic Soundscape) */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-900/25 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="font-display font-bold text-amber-950 flex items-center gap-1.5">
                  {audioSettings.muted ? (
                    <VolumeX className="w-4 h-4 text-rose-700 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  )}
                  <span className="truncate">Khmer Dynamic Soundscape</span>
                </span>
                {audioSettings.currentTrack && (
                  <div className="text-[10px] text-amber-800 truncate">
                    Now Playing: {BGM_TRACK_META[audioSettings.currentTrack].icon}{' '}
                    <strong>{BGM_TRACK_META[audioSettings.currentTrack].name}</strong> (
                    {BGM_TRACK_META[audioSettings.currentTrack].mood})
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => soundManager.toggleMute()}
                className={`px-2.5 py-1 rounded-lg font-display font-bold text-[11px] border shrink-0 cursor-pointer ${
                  audioSettings.muted
                    ? 'bg-rose-700 text-white border-rose-950'
                    : 'bg-emerald-700 text-white border-emerald-950'
                }`}
              >
                {audioSettings.muted ? 'Muted All' : 'Mute All: Off'}
              </button>
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between font-bold text-amber-950 text-[11px]">
                <span>Master Volume</span>
                <span>{Math.round(audioSettings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.masterVolume * 100)}
                onChange={(e) => soundManager.setMasterVolume(Number(e.target.value) / 100)}
                className="w-full accent-sky-700"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-bold text-amber-900 text-[11px]">
                <span>Music Volume (BGM)</span>
                <span>{Math.round(audioSettings.bgmVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.bgmVolume * 100)}
                onChange={(e) => soundManager.setBgmVolume(Number(e.target.value) / 100)}
                className="w-full accent-amber-700"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between font-bold text-amber-900 text-[11px]">
                <span>SFX Volume</span>
                <span>{Math.round(audioSettings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(audioSettings.sfxVolume * 100)}
                onChange={(e) => soundManager.setSfxVolume(Number(e.target.value) / 100)}
                className="w-full accent-emerald-700"
              />
            </label>

            <div className="space-y-1">
              <div className="text-[10px] font-bold text-amber-900 uppercase">
                Preview Scene Soundtracks (Crossfade)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                {(['village', 'cavern', 'boss', 'festival'] as BgmTrack[]).map((tid) => {
                  const meta = BGM_TRACK_META[tid];
                  const active = audioSettings.currentTrack === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        soundManager.unlock();
                        soundManager.playBgm(tid);
                      }}
                      className={`px-2 py-1 rounded-lg border font-display font-bold text-[10px] transition cursor-pointer ${
                        active
                          ? 'bg-amber-800 text-amber-50 border-amber-950 shadow'
                          : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                      }`}
                    >
                      {meta.icon} {tid.charAt(0).toUpperCase() + tid.slice(1)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {(
                [
                  ['signature_skill', '✨ Skill [Q]'],
                  ['ore_shatter', '⛏️ Ore Shatter'],
                  ['harvest', '🌾 Harvest'],
                  ['coin', '🪙 Coin'],
                  ['level_up', '🎺 Level Up'],
                  ['bonk', '🍳 BONK!'],
                ] as const
              ).map(([sfx, label]) => (
                <button
                  key={sfx}
                  type="button"
                  onClick={() => soundManager.playSfx(sfx)}
                  className="px-2 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-900/30 font-bold text-[10px] text-amber-950 cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* VFX Quality, Auto-FPS Guard & Show FPS Toggle (Update 1.7 + 1.9) */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-900/25 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-display font-bold text-amber-950">
                  ✨ VFX Quality &amp; Auto-FPS Guard
                </div>
                <div className="text-[10px] text-amber-900/85">
                  Auto-FPS drops to Performance Mode automatically if FPS dips under 40 for 3s on mobile.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  vfxManager.setShowFps(!fpsSnap.showFps);
                }}
                className={`px-2.5 py-1 rounded-lg border font-display font-bold text-[10px] shrink-0 cursor-pointer ${
                  fpsSnap.showFps
                    ? 'bg-emerald-700 text-white border-emerald-950'
                    : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                }`}
              >
                {fpsSnap.showFps ? `Show FPS: ON (${fpsSnap.fps})` : 'Show FPS: OFF'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  vfxManager.setQuality('high');
                }}
                className={`px-2.5 py-1.5 rounded-xl border font-display font-bold text-[11px] transition ${
                  vfxQuality === 'high'
                    ? 'bg-purple-800 text-amber-100 border-purple-950 shadow'
                    : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                }`}
              >
                ✨ High (Bloom)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  vfxManager.setQuality('performance');
                }}
                className={`px-2.5 py-1.5 rounded-xl border font-display font-bold text-[11px] transition ${
                  vfxQuality === 'performance'
                    ? 'bg-emerald-700 text-white border-emerald-950 shadow'
                    : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                }`}
              >
                ⚡ Performance (Mobile)
              </button>
            </div>
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="w-full px-3 py-2 rounded-xl bg-sky-700 hover:bg-sky-600 text-white border border-sky-950 font-display font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              <span>{isFullscreen ? 'Exit Fullscreen Mode' : '📱 Enter Mobile Fullscreen (Anti-Zoom Locked)'}</span>
            </button>

            {onInstallPwa && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  onInstallPwa();
                }}
                className={`w-full px-3 py-2 rounded-xl border font-display font-bold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer ${
                  canInstallPwa
                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white border-emerald-950 shadow'
                    : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-900/35'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {canInstallPwa
                    ? '📲 Install App — ភូមិខ្ញុំ (Home Screen)'
                    : '📲 Install App (Add to Home Screen)'}
                </span>
              </button>
            )}
          </div>

          {/* 4-Season Khmer Calendar & Weather Preview */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-900/25 space-y-2">
            <div className="font-display font-bold text-amber-950">
              4-Season Khmer Weather Cycle
            </div>
            <p className="text-[11px] text-amber-900/90 leading-snug">
              <strong>Active Effect:</strong> {seasonSnap.season.effectText}
              <br />
              <strong>Season Festival:</strong> {seasonSnap.season.festival}
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {SEASON_ORDER.map((sid: SeasonId) => {
                const s = SEASONS[sid];
                const active = seasonSnap.season.id === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      seasonClock.setSeasonOverride(sid);
                    }}
                    className={`p-2 rounded-xl border text-left transition ${
                      active
                        ? 'bg-emerald-700 text-white border-emerald-950 shadow'
                        : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                    }`}
                  >
                    <div className="font-display font-bold text-[11px]">
                      {s.icon} {s.shortLabel}
                    </div>
                    <div className="text-[9px] opacity-85">{s.weatherLabel}</div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[10px] font-bold text-amber-900 uppercase">Time of Day:</span>
              {(
                [
                  [null, 'Auto'],
                  ['day', '☀️ Day'],
                  ['sunset', '🌇 Sunset'],
                  ['night', '🌙 Night'],
                ] as Array<[DayPeriod | null, string]>
              ).map(([p, label]) => {
                const currentOverride = seasonClock.getOverrides().period;
                const active = currentOverride === p;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('click');
                      seasonClock.setPeriodOverride(p);
                    }}
                    className={`px-2 py-1 rounded-lg border text-[10px] font-bold ${
                      active
                        ? 'bg-indigo-800 text-white border-indigo-950'
                        : 'bg-white text-amber-950 border-amber-900/25'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Update 2.5: Server-Wide World Boss Raid & Ancient Awakening Test Controls */}
          <div className="p-3 rounded-xl bg-gradient-to-br from-cyan-50 to-amber-50 border-2 border-cyan-700/40 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-slate-950">
                🐉 Ancient Naga Colossus World Boss &amp; Awakening (Test)
              </span>
              {worldBossSnap.active && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[9px]">
                  LIVE NOW
                </span>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('victory');
                  worldBossManager.spawnNow(true);
                  setSettingsModalOpen(false);
                }}
                className="px-3 py-2 rounded-xl bg-gradient-to-r from-cyan-600 via-teal-600 to-amber-500 hover:from-cyan-500 hover:to-amber-400 text-white border border-slate-950 font-display font-bold text-[11px] shadow cursor-pointer"
              >
                🐉 Spawn World Boss Now
              </button>
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('magic');
                  const next = !blackMarketSnap.active;
                  worldEventManager.triggerBlackMarket(next);
                  setSettingsModalOpen(false);
                }}
                className={`px-3 py-2 rounded-xl border font-display font-bold text-[11px] shadow cursor-pointer ${
                  blackMarketSnap.active
                    ? 'bg-emerald-900 hover:bg-emerald-800 text-amber-200 border-amber-400'
                    : 'bg-gradient-to-r from-slate-900 via-emerald-900 to-amber-800 hover:brightness-110 text-amber-100 border-amber-500/70'
                }`}
              >
                {blackMarketSnap.active
                  ? '🏮 Despawn Black Market'
                  : '🌧️ Spawn Black Market (Bamboo Forest)'}
              </button>
              {onGrantTestAwakeningKit && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('level_up');
                    onGrantTestAwakeningKit();
                    setSettingsModalOpen(false);
                  }}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-200 border border-cyan-400 font-display font-bold text-[11px] shadow cursor-pointer"
                >
                  🌌 Test Awakening Kit (+10 &amp; Catalysts)
                </button>
              )}
            </div>
          </div>

          {/* Update 1.4: Trigger World Event (Test Selector) */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-900/25 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-amber-950">
                ⚡ Trigger World Event (Test)
              </span>
              {activeWorldEvent && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    worldEventManager.clearEvent();
                  }}
                  className="px-2 py-0.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[10px] cursor-pointer"
                >
                  End Active Event
                </button>
              )}
            </div>
            <p className="text-[10px] text-amber-900/85 leading-snug">
              Instantly launch any Dynamic World Event without waiting for the timer. Alerts broadcast on the live ticker &amp; spawn across their target maps!
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {WORLD_EVENT_LIST.map((ev) => {
                const isRunning = activeWorldEvent?.eventId === ev.id;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('magic');
                      worldEventManager.triggerEvent(ev.id as WorldEventId, true);
                    }}
                    className={`p-2 rounded-xl border-2 text-left transition cursor-pointer ${
                      isRunning
                        ? 'bg-purple-800 text-amber-50 border-amber-400 shadow'
                        : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                    }`}
                  >
                    <div className="font-display font-bold text-[11px]">
                      {ev.icon} {ev.name}
                    </div>
                    <div className="text-[9px] opacity-80">
                      {Math.round(ev.durationMs / 60000)}m · {ev.targetMaps.join(', ').replace(/_/g, ' ')}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Update 1.5: Trigger Khmer Seasonal Festival (Test Selector) */}
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-900/25 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-bold text-amber-950">
                🏮 Trigger Festival (Test)
              </span>
              {seasonClock.getFestivalOverride() && (
                <button
                  type="button"
                  onClick={() => {
                    soundManager.playSfx('click');
                    seasonClock.setFestivalOverride(null);
                  }}
                  className="px-2 py-0.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-[10px] cursor-pointer"
                >
                  Auto Season
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {KHMER_FESTIVAL_LIST.map((f) => {
                const active = seasonSnap.activeFestival === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      soundManager.playSfx('magic');
                      seasonClock.setFestivalOverride(f.id as FestivalId);
                      EventBus.emit('ui:toast', {
                        text: `${f.icon} Festival Active: ${f.name} (${f.khmerName})!`,
                      });
                    }}
                    className={`p-2 rounded-xl border-2 text-left transition cursor-pointer ${
                      active
                        ? 'bg-sky-700 text-amber-50 border-amber-400 shadow'
                        : 'bg-white hover:bg-amber-100 text-amber-950 border-amber-900/25'
                    }`}
                  >
                    <div className="font-display font-bold text-[11px]">
                      {f.icon} {f.shortTag}
                    </div>
                    <div className="text-[9px] opacity-80 truncate">{f.khmerName}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {onOpenAdmin && (
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundManager.playSfx('click');
                  setSettingsModalOpen(false);
                  onOpenAdmin();
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-amber-300/90 border border-amber-500/40 font-mono text-[10px] flex items-center gap-1 cursor-pointer"
                title="Owner-Only GM Control Panel (Ctrl+Shift+G)"
              >
                <Shield className="w-3 h-3" /> Founder / GM Panel
              </button>
            </div>
          )}
        </div>
      </NativeDialog>
    </>
  );
};
