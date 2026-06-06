// ===========================================================================
// Enemy: una criatura con IA dirigida por su 'behavior' (definido en datos).
// Se autogestiona en preUpdate (Phaser lo llama cada frame automáticamente).
// ===========================================================================

import Phaser from 'phaser';
import { Creature } from './Creature';
import type { EnemyDef } from '../data/enemies';
import type { GameScene } from '../scenes/GameScene';

export class Enemy extends Creature {
  def: EnemyDef;
  private gs: GameScene;
  private lastFire = 0;
  private wobbleUntil = 0;
  private wobbleOffset = 0;
  private nextFlicker = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, def: EnemyDef) {
    super(scene, x, y, `tex_enemy_${def.key}`);
    this.gs = scene as GameScene;
    this.def = def;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.touchDamage = def.touchDamage;
    this.energyReward = def.energyReward;
    this.isGhost = def.behavior === 'ghost';

    // La textura del enemigo es un círculo de diámetro 2*radius, así que el
    // cuerpo circular se centra con offset 0,0.
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(def.radius, 0, 0);
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) return;

    const player = this.gs.player;
    if (!player || !player.active) {
      this.setVelocity(0, 0);
      return;
    }

    // Durante el knockback la IA no toca la velocidad.
    if (time < this.knockbackUntil) return;

    switch (this.def.behavior) {
      case 'chase':
        this.moveToward(player.x, player.y, this.def.speed);
        break;
      case 'erratic':
        this.erratic(time, player.x, player.y);
        break;
      case 'shooter':
        this.kite(time, player, 220);
        break;
      case 'sower':
        this.kite(time, player, 250);
        break;
      case 'tank':
        this.kite(time, player, 190);
        break;
      case 'ghost':
        this.ghost(time, player.x, player.y);
        break;
    }
  }

  // --- Movimiento -----------------------------------------------------------
  private moveToward(tx: number, ty: number, speed: number) {
    const a = Phaser.Math.Angle.Between(this.x, this.y, tx, ty);
    this.setVelocity(Math.cos(a) * speed, Math.sin(a) * speed);
  }

  private erratic(time: number, tx: number, ty: number) {
    if (time > this.wobbleUntil) {
      this.wobbleOffset = Phaser.Math.FloatBetween(-1.2, 1.2);
      this.wobbleUntil = time + Phaser.Math.Between(250, 550);
    }
    const a = Phaser.Math.Angle.Between(this.x, this.y, tx, ty) + this.wobbleOffset;
    this.setVelocity(Math.cos(a) * this.def.speed, Math.sin(a) * this.def.speed);
  }

  /** Mantener distancia + strafe + disparar. */
  private kite(time: number, player: { x: number; y: number }, desired: number) {
    const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const toPlayer = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const sp = this.def.speed;

    if (dist < desired * 0.85) {
      this.setVelocity(-Math.cos(toPlayer) * sp, -Math.sin(toPlayer) * sp); // alejarse
    } else if (dist > desired * 1.25) {
      this.setVelocity(Math.cos(toPlayer) * sp, Math.sin(toPlayer) * sp); // acercarse
    } else {
      const strafe = toPlayer + Math.PI / 2;
      this.setVelocity(Math.cos(strafe) * sp * 0.6, Math.sin(strafe) * sp * 0.6);
    }

    if (this.def.ranged) this.tryFire(time, player);
  }

  private ghost(time: number, tx: number, ty: number) {
    // Aparece / desaparece. Mientras está desvanecido es intangible.
    if (time > this.nextFlicker) {
      this.untargetable = !this.untargetable;
      this.setAlpha(this.untargetable ? 0.22 : 1);
      this.nextFlicker = time + (this.untargetable ? 700 : 1400);
    }
    // Atraviesa obstáculos (el collider los ignora vía processCallback).
    this.moveToward(tx, ty, this.def.speed);
  }

  // --- Disparo --------------------------------------------------------------
  private tryFire(time: number, player: { x: number; y: number }) {
    const rate = this.def.fireRate ?? 1500;
    if (time < this.lastFire + rate) return;
    this.lastFire = time;
    const a = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    this.gs.fireBullet({
      x: this.x,
      y: this.y,
      angle: a,
      speed: this.def.projectileSpeed ?? 200,
      damage: this.def.projectileDamage ?? 1,
      maxDist: 700,
      owner: 'enemy',
      color: this.def.projectileColor ?? 0xffffff,
      slow: this.def.slowOnHit
    });
  }
}
