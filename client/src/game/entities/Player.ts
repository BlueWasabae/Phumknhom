import Phaser from 'phaser';
import type { EquippedLoadout, KhmerEmoteId, PlayerState, ZoneType } from '@shared/types';
import { KHMER_EMOTES } from '@shared/emotes';
import { getAchievementBadgeIcon } from '@shared/achievements';
import { PaperDoll, type PaperDollFacing, type PaperDollPose } from './PaperDoll';
import { Pet } from './Pet';
import { MountEntity, getMountSpec } from './MountEntity';

export type FacingDirection = PaperDollFacing;

const WALK_FRAMES: PaperDollPose[] = ['walk1', 'walk2', 'walk3', 'walk4'];

/**
 * Unified Player entity hosting:
 * - Invisible Arcade Physics body (foot collider in Overworld, full platformer body in Dungeon)
 * - 8-layer modular 16-bit chibi PaperDoll Container with 4-frame walk, squash-and-stretch jump/land & weapon grip
 * - Companion Pet entity (with bobbing follow & Barami Spirit Tamer dungeon auto-attack)
 * - Soft dark oval ground shadow, nameplate, 4.5s overhead speech bubble, and 3s floating emote
 */
export class Player {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public readonly body: Phaser.Physics.Arcade.Body;
  public readonly shadow: Phaser.GameObjects.Image;
  public readonly paperDoll: PaperDoll;
  public pet: Pet | null = null;
  public mount: MountEntity | null = null;
  public state: PlayerState;
  public facing: FacingDirection = 'down';

  private scene: Phaser.Scene;
  private zone: ZoneType;
  private uiScale: number;
  private baseDollScale: number;
  private squashX = 1;
  private squashY = 1;
  private wasOnGround = true;

  private nameTag: Phaser.GameObjects.Text;
  private bubbleBg: Phaser.GameObjects.Graphics;
  private bubbleText: Phaser.GameObjects.Text;
  private emoteText: Phaser.GameObjects.Text;

  private bubbleExpiresAt = 0;
  private emoteExpiresAt = 0;
  private activeKhmerEmote: KhmerEmoteId | null = null;
  private activeKhmerEmoteExpiresAt = 0;
  private currentPose: PaperDollPose = 'idle';

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    state: PlayerState,
    zone: ZoneType
  ) {
    this.scene = scene;
    this.state = {
      ...state,
      zone,
      weapon: { ...state.weapon },
      loadout: { ...state.loadout },
      currencies: { ...state.currencies },
      lifeStats: { ...state.lifeStats },
    };
    this.zone = zone;
    const isPlatformer = zone === 'dungeon' || zone === 'cavern';
    this.facing = isPlatformer ? 'right' : 'down';
    this.uiScale = zone === 'overworld' ? 0.44 : 1;

    this.sprite = scene.physics.add.sprite(x, y, 'player_collider', 0);
    this.sprite.setVisible(false);
    this.sprite.setCollideWorldBounds(true);

    if (zone === 'overworld') {
      this.sprite.setScale(1.15);
      this.sprite.setSize(10, 6).setOffset(3, 10);
    } else {
      this.sprite.setScale(2.65);
      this.sprite.setSize(10, 14).setOffset(3, 2);
    }
    this.body = this.sprite.body as Phaser.Physics.Arcade.Body;

    // Soft dark oval ground shadow directly beneath boots
    this.shadow = scene.add
      .image(x, y + (zone === 'overworld' ? 8 : 21), 'soft_shadow')
      .setScale(zone === 'overworld' ? 0.36 : 0.82, zone === 'overworld' ? 0.24 : 0.48)
      .setAlpha(0.75)
      .setDepth(zone === 'overworld' ? y + 6 : 48);

    // 10-Layer Modular 24x32 Pixel-Art Human Chibi Paper-Doll
    this.baseDollScale = zone === 'overworld' ? 0.48 : 1.08;
    this.paperDoll = new PaperDoll(scene, x, y, this.state.loadout, `pd_${zone}`);
    this.paperDoll.setScale(this.baseDollScale);
    if (isPlatformer) {
      this.paperDoll.setDepth(50);
    }

    // Companion Pet Entity — NEVER instantiate when loadout.pet is null!
    this.syncPetInstance(this.state.loadout.pet);

    // Rideable Khmer Mount Entity (active in Overworld maps only; auto-dismounted indoors/dungeons/caverns)
    if (zone === 'overworld') {
      this.mount = new MountEntity(scene, x, y);
      this.mount.setMount(this.state.activeMount);
    }

    // Nameplate (with equipped Achievement Badge Icon & gold [KROM] guild tag!) + Overhead Speech Bubble + Emote
    this.nameTag = scene.add
      .text(x, y + 14, this.formatDisplayName(this.state), {
        fontFamily: 'Fredoka, Kantumruy Pro, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: this.state.kromTag ? '#fde047' : zone === 'overworld' ? '#ffffff' : '#fef9c3',
        stroke: '#0f172a',
        strokeThickness: 4,
      })
      .setResolution(2)
      .setScale(this.uiScale)
      .setOrigin(0.5, 0)
      .setDepth(2500);

    this.bubbleBg = scene.add.graphics().setDepth(3000).setVisible(false);
    this.bubbleText = scene.add
      .text(0, 0, '', {
        fontFamily: 'Kantumruy Pro, system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#1e293b',
        wordWrap: { width: 185 },
        align: 'center',
      })
      .setResolution(2)
      .setScale(this.uiScale)
      .setOrigin(0.5, 1)
      .setDepth(3001)
      .setVisible(false);

    this.emoteText = scene.add
      .text(0, 0, '', { fontSize: '26px' })
      .setResolution(2)
      .setScale(this.uiScale)
      .setOrigin(0.5, 1)
      .setDepth(3002)
      .setVisible(false);
  }

  get x(): number {
    return this.sprite.x;
  }

  get y(): number {
    return this.sprite.y;
  }

  get facingRight(): boolean {
    return this.facing !== 'left';
  }

  /**
   * Triggers crisp elastic squash-and-stretch (e.g. jump stretch or land/attack squash)
   */
  public triggerSquash(sx: number, sy: number): void {
    this.squashX = sx;
    this.squashY = sy;
  }

  /**
   * Plays a full multi-frame 16-bit kinetic sword/weapon swing arc + body lunge + slash smear VFX!
   */
  public playAttackSwing(
    aimAngle: number | null = null,
    comboStep = 1,
    kind: 'melee' | 'ranged' | 'magic' = 'melee'
  ): void {
    const dir = aimAngle !== null ? (Math.cos(aimAngle) < 0 ? -1 : 1) : this.facing === 'left' ? -1 : 1;
    const step = ((Math.max(1, comboStep) - 1) % 3) + 1;
    this.paperDoll.triggerWeaponSwing(step, this.scene.time.now);
    this.triggerSquash(step === 3 ? 1.24 : 1.15, step === 3 ? 0.84 : 0.9);

    const depthBase = this.zone === 'overworld' ? this.sprite.y + 18 : 66;
    const scaleBase = this.zone === 'overworld' ? 0.56 : 1.15;
    const fxX = this.sprite.x + (aimAngle !== null ? Math.cos(aimAngle) * (this.zone === 'overworld' ? 14 : 28) : dir * (this.zone === 'overworld' ? 14 : 26));
    const fxY = this.sprite.y + (this.zone === 'overworld' ? -4 : -8) + (aimAngle !== null ? Math.sin(aimAngle) * (this.zone === 'overworld' ? 10 : 22) : 0);

    if (kind === 'magic' || kind === 'ranged') {
      if (this.scene.textures.exists('player_fx_magic_cast') && this.scene.anims.exists('player_fx_magic_cast_anim')) {
        const castSpr = this.scene.add
          .sprite(fxX, fxY, 'player_fx_magic_cast', 0)
          .setScale(scaleBase * 0.92)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(depthBase);
        if (kind === 'ranged') castSpr.setTint(0x34d399);
        castSpr.play('player_fx_magic_cast_anim');
        castSpr.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => castSpr.destroy());
      }
      return;
    }

    const sheetKey =
      step === 3
        ? 'player_fx_sword_spin_3'
        : step === 2
          ? 'player_fx_sword_slash_2'
          : 'player_fx_sword_slash_1';
    const animKey = `${sheetKey}_anim`;
    if (this.scene.textures.exists(sheetKey) && this.scene.anims.exists(animKey)) {
      const slash = this.scene.add
        .sprite(step === 3 ? this.sprite.x : fxX, step === 3 ? this.sprite.y - 6 : fxY, sheetKey, 0)
        .setScale(scaleBase * (step === 3 ? 1.15 : 1.05))
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(depthBase);
      if (step !== 3) {
        if (aimAngle !== null) {
          slash.setRotation(aimAngle);
          slash.setFlipY(Math.cos(aimAngle) < 0);
        } else {
          slash.setFlipX(dir < 0);
        }
      }
      slash.play(animKey);
      slash.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => slash.destroy());
    }
  }

  /**
   * Plays animated takeoff dust ring OR blooming double-jump Khmer lotus burst + mid-air tuck spin!
   */
  public playJumpEffect(isDoubleJump = false): void {
    this.triggerSquash(0.8, 1.24);
    const footY = this.sprite.y + (this.zone === 'overworld' ? 8 : 20);
    const depth = this.zone === 'overworld' ? this.sprite.y + 12 : 58;
    const scale = this.zone === 'overworld' ? 0.52 : 1.05;

    if (isDoubleJump) {
      this.paperDoll.triggerDoubleJumpSpin(this.facing === 'left' ? -1 : 1, this.scene.time.now);
      if (
        this.scene.textures.exists('player_fx_double_jump_lotus') &&
        this.scene.anims.exists('player_fx_double_jump_lotus_anim')
      ) {
        const lotus = this.scene.add
          .sprite(this.sprite.x, footY, 'player_fx_double_jump_lotus', 0)
          .setScale(scale * 1.15)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(depth);
        lotus.play('player_fx_double_jump_lotus_anim');
        lotus.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => lotus.destroy());
      }
    } else if (
      this.scene.textures.exists('player_fx_jump_dust') &&
      this.scene.anims.exists('player_fx_jump_dust_anim')
    ) {
      const dust = this.scene.add
        .sprite(this.sprite.x, footY, 'player_fx_jump_dust', 0)
        .setScale(scale)
        .setDepth(depth);
      dust.play('player_fx_jump_dust_anim');
      dust.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => dust.destroy());
    }
  }

  /**
   * Plays wide landing dust puff ring + elastic ground impact squash.
   */
  public playLandEffect(): void {
    this.triggerSquash(1.24, 0.78);
    if (
      this.scene.textures.exists('player_fx_jump_dust') &&
      this.scene.anims.exists('player_fx_jump_dust_anim')
    ) {
      const dust = this.scene.add
        .sprite(this.sprite.x, this.sprite.y + 20, 'player_fx_jump_dust', 0)
        .setScale(1.22, 0.92)
        .setAlpha(0.88)
        .setDepth(56);
      dust.play('player_fx_jump_dust_anim');
      dust.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => dust.destroy());
    }
  }

  /**
   * Plays horizontal speed-line wind burst + 3 fading afterimage trails on Dash!
   */
  public playDashEffect(dir: number): void {
    this.triggerSquash(1.26, 0.82);
    if (
      this.scene.textures.exists('player_fx_dash_burst') &&
      this.scene.anims.exists('player_fx_dash_burst_anim')
    ) {
      const burst = this.scene.add
        .sprite(this.sprite.x - dir * 18, this.sprite.y + 2, 'player_fx_dash_burst', 0)
        .setScale(1.15)
        .setFlipX(dir < 0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(58);
      burst.play('player_fx_dash_burst_anim');
      burst.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => burst.destroy());
    }
    // 3 quick fading cyan-gold silhouette ghosts behind the dashing hero
    for (let i = 0; i < 3; i++) {
      this.scene.time.delayedCall(i * 42, () => {
        if (!this.sprite?.active) return;
        const ring = this.scene.add
          .ellipse(this.sprite.x, this.sprite.y + 2, 22, 34, i % 2 === 0 ? 0xfacc15 : 0x38bdf8, 0.34)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(49);
        this.scene.tweens.add({
          targets: ring,
          alpha: 0,
          scaleX: 0.45,
          duration: 180,
          onComplete: () => ring.destroy(),
        });
      });
    }
  }

  /**
   * Plays crisp 6-frame directional star-burst impact spark when an attack hits a target!
   */
  public playHitImpact(x: number, y: number, isCrit = false): void {
    if (
      this.scene.textures.exists('player_fx_hit_impact') &&
      this.scene.anims.exists('player_fx_hit_impact_anim')
    ) {
      const spark = this.scene.add
        .sprite(x, y, 'player_fx_hit_impact', 0)
        .setScale(isCrit ? 1.35 : 0.95)
        .setRotation(Math.random() * Math.PI)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(74);
      if (isCrit) spark.setTint(0xfde047);
      spark.play('player_fx_hit_impact_anim');
      spark.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => spark.destroy());
    }
  }

  /**
   * Sets live 360° cursor-following weapon aim angle (radians) in combat/cavern scenes.
   */
  public setAimAngle(angle: number | null): void {
    this.paperDoll.setAimAngle(angle);
  }

  private syncPetInstance(petId: string | null): void {
    if (!petId) {
      this.pet?.destroy();
      this.pet = null;
      return;
    }
    const stage = this.state.petProgress?.[petId]?.stage ?? 1;
    if (!this.pet) {
      this.pet = new Pet(this.scene, this.sprite.x - 20, this.sprite.y, petId, this.zone, `pet_${this.zone}`, stage);
    } else {
      this.pet.setPet(petId, stage);
    }
  }

  private formatDisplayName(s: PlayerState): string {
    const badge = getAchievementBadgeIcon(s.equippedBadgeId);
    const base = s.kromTag ? `[${s.kromTag}] ${s.name}` : s.name;
    return badge ? `${badge} ${base}` : base;
  }

  public applyLoadoutUpdate(loadout: EquippedLoadout, nextState: PlayerState): void {
    if (
      this.state.name !== nextState.name ||
      this.state.kromTag !== nextState.kromTag ||
      this.state.equippedBadgeId !== nextState.equippedBadgeId
    ) {
      this.nameTag.setText(this.formatDisplayName(nextState));
      this.nameTag.setColor(nextState.kromTag ? '#fde047' : this.zone === 'overworld' ? '#ffffff' : '#fef9c3');
    }

    this.state = {
      ...nextState,
      zone: this.zone,
      weapon: { ...nextState.weapon },
      loadout: { ...loadout },
      currencies: { ...nextState.currencies },
      lifeStats: { ...nextState.lifeStats },
      activeBuffs: [...nextState.activeBuffs],
      quickSnackSlots: [...nextState.quickSnackSlots],
    };
    this.paperDoll.setLoadout(loadout);
    this.syncPetInstance(loadout.pet);
    this.mount?.setMount(this.zone === 'overworld' ? this.state.activeMount : null);
  }

  public syncPlayerState(nextState: PlayerState): void {
    const loadoutChanged =
      this.state.loadout.hat !== nextState.loadout.hat ||
      this.state.loadout.shirt !== nextState.loadout.shirt ||
      this.state.loadout.pants !== nextState.loadout.pants ||
      this.state.loadout.wings !== nextState.loadout.wings ||
      this.state.loadout.pet !== nextState.loadout.pet ||
      this.state.loadout.weapon !== nextState.loadout.weapon ||
      this.state.loadout.armor !== nextState.loadout.armor ||
      this.state.loadout.showVanityOverArmor !== nextState.loadout.showVanityOverArmor ||
      this.state.loadout.hairStyle !== nextState.loadout.hairStyle ||
      this.state.loadout.hairColor !== nextState.loadout.hairColor ||
      this.state.loadout.skinColor !== nextState.loadout.skinColor ||
      this.state.loadout.skinTone !== nextState.loadout.skinTone ||
      this.state.loadout.eyeStyle !== nextState.loadout.eyeStyle ||
      this.state.loadout.eyeColor !== nextState.loadout.eyeColor ||
      this.state.loadout.eyebrowStyle !== nextState.loadout.eyebrowStyle ||
      this.state.loadout.faceStyle !== nextState.loadout.faceStyle;

    if (
      this.state.name !== nextState.name ||
      this.state.kromTag !== nextState.kromTag ||
      this.state.equippedBadgeId !== nextState.equippedBadgeId
    ) {
      this.nameTag.setText(this.formatDisplayName(nextState));
      this.nameTag.setColor(nextState.kromTag ? '#fde047' : this.zone === 'overworld' ? '#ffffff' : '#fef9c3');
    }

    this.state = {
      ...nextState,
      zone: this.zone,
      weapon: { ...nextState.weapon },
      loadout: { ...nextState.loadout },
      currencies: { ...nextState.currencies },
      lifeStats: { ...nextState.lifeStats },
      activeBuffs: [...nextState.activeBuffs],
      quickSnackSlots: [...nextState.quickSnackSlots],
    };

    if (loadoutChanged) {
      this.paperDoll.setLoadout(this.state.loadout);
      this.syncPetInstance(this.state.loadout.pet);
    } else if (this.state.loadout.pet && this.pet) {
      const stage = this.state.petProgress?.[this.state.loadout.pet]?.stage ?? 1;
      this.pet.setEvolutionStage(stage);
    }
    this.mount?.setMount(this.zone === 'overworld' ? this.state.activeMount : null);
  }

  public showSpeechBubble(text: string, durationMs = 5500): void {
    const clean = text.trim().slice(0, 120);
    if (!clean) return;
    this.bubbleText.setText(clean).setVisible(true).setDepth(3201);
    this.bubbleBg.setVisible(true).setDepth(3200);
    this.bubbleExpiresAt = this.scene.time.now + durationMs;
    this.bubbleText.setScale(this.uiScale * 0.72);
    this.scene.tweens.add({
      targets: this.bubbleText,
      scale: this.uiScale,
      duration: 140,
      ease: 'Back.easeOut',
    });
  }

  public showEmote(emoji: string, durationMs = 3000): void {
    this.emoteText.setText(emoji).setVisible(true);
    this.emoteExpiresAt = this.scene.time.now + durationMs;
  }

  public playKhmerEmote(emoteId: KhmerEmoteId): void {
    const def = KHMER_EMOTES[emoteId];
    if (!def) return;
    this.activeKhmerEmote = emoteId;
    this.activeKhmerEmoteExpiresAt = def.looping ? Number.POSITIVE_INFINITY : this.scene.time.now + def.durationMs;
    this.paperDoll.setActiveEmote(emoteId, this.scene.time.now);
    this.showEmote(def.icon, def.looping ? 2600 : def.durationMs);
  }

  public stopKhmerEmote(): void {
    if (!this.activeKhmerEmote) return;
    this.activeKhmerEmote = null;
    this.activeKhmerEmoteExpiresAt = 0;
    this.paperDoll.setActiveEmote(null);
  }

  public playStateAnimation(
    mode: 'idle' | 'walk' | 'jump' | 'jump_rise' | 'jump_fall' | 'attack' | 'walk_attack' | 'hurt' | 'parry'
  ): void {
    if (mode === 'walk') {
      const frameIdx = Math.floor(this.scene.time.now / 115) % WALK_FRAMES.length;
      this.currentPose = WALK_FRAMES[frameIdx];
    } else if (mode === 'attack' || mode === 'walk_attack') {
      this.currentPose = Math.abs(this.body.velocity.x) > 35 ? 'walk_attack' : 'attack';
    } else if (mode === 'hurt') {
      this.currentPose = 'hurt';
    } else if (mode === 'parry') {
      this.currentPose = 'parry';
    } else if (mode === 'jump' || mode === 'jump_rise' || mode === 'jump_fall') {
      this.currentPose =
        this.body.velocity.y < -30 ? 'jump_rise' : this.body.velocity.y > 35 ? 'jump_fall' : 'jump';
    } else {
      this.currentPose = 'idle';
    }
  }

  /**
   * CraftPix-inspired 2-frame solid crimson hurt recoil pose + squash punch!
   */
  public playHurtRecoil(): void {
    this.currentPose = 'hurt';
    this.triggerSquash(1.18, 0.84);
    this.paperDoll.flashHurtCrimson(180);
  }

  public syncVisuals(time: number, onGround = true): void {
    // Automatic squash-and-stretch + landing dust ring in side-scrolling Dungeon & Cavern arenas!
    if (this.zone === 'dungeon' || this.zone === 'cavern' || this.zone === 'world_boss' || this.zone === 'tower') {
      if (!this.wasOnGround && onGround) {
        this.playLandEffect();
      } else if (this.wasOnGround && !onGround && this.body.velocity.y < -80) {
        this.triggerSquash(0.84, 1.2);
      }
      this.wasOnGround = onGround;
    }

    // Smooth elastic spring return to (1, 1)
    this.squashX += (1 - this.squashX) * 0.22;
    this.squashY += (1 - this.squashY) * 0.22;
    this.paperDoll.setScale(this.baseDollScale * this.squashX, this.baseDollScale * this.squashY);

    const activeMountSpec = this.zone === 'overworld' ? getMountSpec(this.state.activeMount) : null;
    const isMoving = Math.hypot(this.body.velocity.x, this.body.velocity.y) > 12;
    if (this.activeKhmerEmote) {
      if (isMoving || activeMountSpec || time >= this.activeKhmerEmoteExpiresAt) {
        this.stopKhmerEmote();
      }
    }
    this.mount?.update(this.sprite.x, this.sprite.y, this.facing, isMoving, time);

    const dollOffsetY =
      this.zone === 'overworld' ? 8 + (activeMountSpec ? activeMountSpec.seatOffsetY : 0) : 21;
    this.paperDoll.setPosition(this.sprite.x, this.sprite.y + dollOffsetY);
    this.paperDoll.setPoseAndFacing(activeMountSpec ? 'idle' : this.currentPose, this.facing, time);

    if (this.zone === 'overworld') {
      const depth = this.sprite.y + 9;
      this.paperDoll.setDepth(depth);
      this.shadow
        .setPosition(this.sprite.x, this.sprite.y + 8)
        .setDepth(depth - 1);
      this.nameTag.setPosition(this.sprite.x, this.sprite.y + 11);
    } else {
      this.paperDoll.setDepth(50);
      this.shadow
        .setPosition(this.sprite.x, this.sprite.y + 22)
        .setDepth(48)
        .setScale(onGround ? 0.82 * this.squashX : 0.46, onGround ? 0.48 : 0.28)
        .setAlpha(onGround ? 0.82 : 0.34);
      this.nameTag.setPosition(this.sprite.x, this.sprite.y + 26);
    }

    this.pet?.update(time, this.sprite.x, this.sprite.y, this.facingRight);

    const offsetY = this.zone === 'overworld' ? -24 : -42;
    const s = this.uiScale;

    if (this.bubbleExpiresAt > 0) {
      if (time >= this.bubbleExpiresAt) {
        this.bubbleBg.setVisible(false);
        this.bubbleText.setVisible(false);
        this.bubbleExpiresAt = 0;
      } else {
        const bx = this.sprite.x;
        const by = this.sprite.y + offsetY;
        const padX = 10 * s;
        const padY = 6 * s;
        const tailH = 6 * s;
        this.bubbleText.setPosition(bx, by - tailH);

        const textW = this.bubbleText.displayWidth;
        const textH = this.bubbleText.displayHeight;
        const w = Math.max(44 * s, textW + padX * 2);
        const h = Math.max(22 * s, textH + padY * 2);

        this.bubbleBg.clear();
        this.bubbleBg.fillStyle(0xffffff, 0.98);
        this.bubbleBg.lineStyle(Math.max(1.2, 2.2 * s), 0x334155, 1);
        this.bubbleBg.fillRoundedRect(bx - w / 2, by - tailH - h + padY, w, h, 8 * s);
        this.bubbleBg.strokeRoundedRect(bx - w / 2, by - tailH - h + padY, w, h, 8 * s);
        this.bubbleBg.fillStyle(0xffffff, 0.98);
        this.bubbleBg.fillTriangle(
          bx - 5 * s,
          by - tailH + padY,
          bx + 5 * s,
          by - tailH + padY,
          bx,
          by + padY
        );
      }
    }

    if (this.emoteExpiresAt > 0) {
      if (time >= this.emoteExpiresAt) {
        this.emoteText.setVisible(false);
        this.emoteExpiresAt = 0;
      } else {
        const floatY = Math.sin(time / 160) * 3 * s;
        const extraY = this.bubbleExpiresAt > 0 ? -38 * s : 0;
        this.emoteText.setPosition(this.sprite.x, this.sprite.y + offsetY + extraY + floatY);
      }
    }
  }

  public destroy(): void {
    this.paperDoll.destroy();
    this.pet?.destroy();
    this.pet = null;
    this.mount?.destroy();
    this.mount = null;
    this.shadow.destroy();
    this.nameTag.destroy();
    this.bubbleBg.destroy();
    this.bubbleText.destroy();
    this.emoteText.destroy();
  }
}
