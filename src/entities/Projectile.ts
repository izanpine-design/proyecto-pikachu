// ===========================================================================
// Projectile: proyectil reutilizable (pooled) tanto del jugador como enemigos.
// Se "apaga" al impactar o al superar su alcance máximo.
// ===========================================================================

import Phaser from 'phaser';
import { TEX, DEPTH } from '../utils/constants';

export type BulletOwner = 'player' | 'enemy';

export interface FireOpts {
  x: number;
  y: number;
  angle: number; // radianes
  speed: number;
  damage: number;
  maxDist: number;
  owner: BulletOwner;
  color?: number;
  crit?: boolean;
  slow?: boolean; // ralentiza al jugador al impactar (semillas de Bulbasaur)
}

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  damage = 1;
  owner: BulletOwner = 'player';
  maxDist = 400;
  originX = 0;
  originY = 0;
  isCrit = false;
  slow = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, TEX.bulletPlayer);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.bullet);
    this.disableBody(true, true);
  }

  fire(opts: FireOpts): this {
    this.owner = opts.owner;
    this.damage = opts.damage;
    this.maxDist = opts.maxDist;
    this.isCrit = !!opts.crit;
    this.slow = !!opts.slow;
    this.originX = opts.x;
    this.originY = opts.y;

    this.setTexture(opts.owner === 'player' ? TEX.bulletPlayer : TEX.bulletEnemy);
    this.enableBody(true, opts.x, opts.y, true, true);
    this.setTint(opts.color ?? 0xffffff);
    this.setScale(opts.crit ? 1.6 : 1);
    this.setActive(true).setVisible(true);

    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setAllowGravity(false);
    body.setCircle(this.width / 2);
    this.setVelocity(Math.cos(opts.angle) * opts.speed, Math.sin(opts.angle) * opts.speed);
    return this;
  }

  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) return;
    const d = Phaser.Math.Distance.Between(this.originX, this.originY, this.x, this.y);
    if (d > this.maxDist) this.kill();
  }

  kill() {
    this.disableBody(true, true);
    this.clearTint();
  }
}
