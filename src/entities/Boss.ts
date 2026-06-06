// ===========================================================================
// Boss: jefe con varias FASES. Al bajar de vida acelera y desbloquea ataques.
// Reutiliza Creature (vida/knockback/flash) y patrones de disparo propios.
// ===========================================================================

import Phaser from 'phaser';
import { Creature } from './Creature';
import type { BossDef } from '../data/levels';
import type { GameScene } from '../scenes/GameScene';

type Attack = BossDef['attacks'][number];

export class Boss extends Creature {
  def: BossDef;
  private gs: GameScene;
  private lastAttack = 0;
  private attackIndex = 0;
  private phase = 0;
  private chargeUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, def: BossDef, levelIndex: number) {
    super(scene, x, y, `tex_boss_${levelIndex}`);
    this.gs = scene as GameScene;
    this.def = def;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.touchDamage = def.touchDamage;
    this.energyReward = def.energyReward;

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(def.radius, 0, 0);
    this.setDepth(13);
  }

  /** Fase actual según el % de vida (0 = sana, phases-1 = casi muerto). */
  private currentPhase(): number {
    const lost = 1 - Math.max(0, this.hp) / this.maxHp;
    return Math.min(this.def.phases - 1, Math.floor(lost * this.def.phases));
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) return;

    const player = this.gs.player;
    if (!player || !player.active) {
      this.setVelocity(0, 0);
      return;
    }

    // Cambio de fase -> pequeño "rugido" visual.
    const ph = this.currentPhase();
    if (ph > this.phase) {
      this.phase = ph;
      this.setTintFill(0xff5555);
      this.scene.time.delayedCall(120, () => this.active && this.clearTint());
    }

    // Durante una embestida ignora el resto del movimiento.
    if (time < this.chargeUntil) return;
    if (time < this.knockbackUntil) return;

    // Movimiento base: mantener media distancia.
    const dist = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const toP = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    const sp = this.def.speed * (1 + this.phase * 0.15);
    if (dist > 260) {
      this.setVelocity(Math.cos(toP) * sp, Math.sin(toP) * sp);
    } else if (dist < 160) {
      this.setVelocity(-Math.cos(toP) * sp * 0.6, -Math.sin(toP) * sp * 0.6);
    } else {
      const strafe = toP + Math.PI / 2;
      this.setVelocity(Math.cos(strafe) * sp * 0.5, Math.sin(strafe) * sp * 0.5);
    }

    // Cadencia de ataque: más rápida en fases avanzadas.
    const interval = Math.max(700, 1800 - this.phase * 350);
    if (time > this.lastAttack + interval) {
      this.lastAttack = time;
      const atk = this.def.attacks[this.attackIndex % this.def.attacks.length];
      this.attackIndex++;
      this.doAttack(atk, time, player);
    }
  }

  private doAttack(atk: Attack, time: number, player: { x: number; y: number }) {
    const color = (this.tintTopLeft as number) || 0xffffff;
    const baseAngle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);

    switch (atk) {
      case 'aimed':
        this.shoot(baseAngle, 320, 2, color);
        break;

      case 'spread': {
        const n = 5 + this.phase; // más balas por fase
        const arc = Phaser.Math.DegToRad(70);
        for (let i = 0; i < n; i++) {
          const a = baseAngle - arc / 2 + (arc / (n - 1)) * i;
          this.shoot(a, 240, 1, color);
        }
        break;
      }

      case 'nova': {
        const n = 14 + this.phase * 4;
        for (let i = 0; i < n; i++) {
          this.shoot((Math.PI * 2 * i) / n, 200, 1, color);
        }
        break;
      }

      case 'charge': {
        // Embestida: telegrafía un instante y se lanza hacia el jugador.
        this.setVelocity(0, 0);
        this.setTintFill(0xffffff);
        this.scene.time.delayedCall(250, () => {
          if (!this.active) return;
          this.clearTint();
          const a = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
          const cs = this.def.speed * 5;
          this.setVelocity(Math.cos(a) * cs, Math.sin(a) * cs);
          this.chargeUntil = this.scene.time.now + 450;
        });
        break;
      }
    }
  }

  private shoot(angle: number, speed: number, dmg: number, color: number) {
    this.gs.fireBullet({
      x: this.x,
      y: this.y,
      angle,
      speed,
      damage: dmg,
      maxDist: 900,
      owner: 'enemy',
      color
    });
  }
}
