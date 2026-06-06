// ===========================================================================
// Creature: clase base para todo lo que tiene vida y recibe golpes
// (enemigos y jefes). Centraliza vida, knockback y el "flash" al ser herido.
// ===========================================================================

import Phaser from 'phaser';
import { DEPTH } from '../utils/constants';

export class Creature extends Phaser.Physics.Arcade.Sprite {
  hp = 1;
  maxHp = 1;
  touchDamage = 1;
  energyReward = 0;
  isGhost = false;
  /** Mientras un fantasma está "desvanecido" no puede ser golpeado. */
  untargetable = false;
  /** Hasta este timestamp la IA cede el control al knockback. */
  knockbackUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, texture: string) {
    super(scene, x, y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.enemy);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCollideWorldBounds(false);
  }

  /** Empuje en dirección opuesta a la fuente del golpe. */
  applyKnockback(fromX: number, fromY: number, force: number, time: number) {
    const a = Phaser.Math.Angle.Between(fromX, fromY, this.x, this.y);
    this.setVelocity(Math.cos(a) * force, Math.sin(a) * force);
    this.knockbackUntil = time + 160;
  }

  /** Aplica daño. Devuelve true si ha muerto con este golpe. */
  hurt(dmg: number): boolean {
    this.hp -= dmg;
    // Flash blanco breve para feedback de impacto.
    this.setTintFill(0xffffff);
    this.scene.time.delayedCall(55, () => {
      if (this.active) this.clearTint();
    });
    return this.hp <= 0;
  }
}
