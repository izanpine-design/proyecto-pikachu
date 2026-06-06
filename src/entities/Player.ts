// ===========================================================================
// Player (Pikachu placeholder).
//  - Movimiento WASD en 8 direcciones.
//  - Apuntado con el ratón, disparo con click izquierdo.
//  - Thunder Burst con ESPACIO (listo por energía de kills O por cooldown).
//  - Invulnerabilidad breve tras recibir daño + posible ralentización.
//
// PUBLICACIÓN: para renombrar "Pikachu", cambia el texto del HUD y la textura
// 'tex_player' generada en BootScene; aquí no hay nada con marca.
// ===========================================================================

import Phaser from 'phaser';
import { TEX, DEPTH } from '../utils/constants';
import type { PlayerStats } from '../data/items';
import type { GameScene } from '../scenes/GameScene';

export class Player extends Phaser.Physics.Arcade.Sprite {
  stats: PlayerStats;
  inventory: string[] = [];
  energy = 0;
  readonly maxEnergy = 100;

  private gs: GameScene;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private lastShot = 0;
  private lastBurst = -99999;
  private invulnUntil = 0;
  private slowUntil = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, stats: PlayerStats, inventory: string[]) {
    super(scene, x, y, TEX.player);
    this.gs = scene as GameScene;
    this.stats = stats;
    this.inventory = inventory;

    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(DEPTH.player);
    this.setCollideWorldBounds(true);
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setCircle(14, this.width / 2 - 14, this.height / 2 - 14);

    this.keys = scene.input.keyboard!.addKeys('W,A,S,D,SPACE') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
  }

  // --- Estado expuesto para el HUD -----------------------------------------
  get energyFrac() {
    return this.energy / this.maxEnergy;
  }
  isInvulnerable(time: number) {
    return time < this.invulnUntil;
  }
  burstReady(time: number) {
    return this.energy >= this.maxEnergy || time - this.lastBurst >= this.stats.burstCooldown;
  }

  addEnergy(n: number) {
    this.energy = Math.min(this.maxEnergy, this.energy + n);
  }

  // --- Bucle principal ------------------------------------------------------
  preUpdate(time: number, delta: number) {
    super.preUpdate(time, delta);
    if (!this.active) return;
    this.handleMovement();
    this.handleShooting(time);
    this.handleBurst(time);
  }

  private handleMovement() {
    let dx = 0;
    let dy = 0;
    if (this.keys.A.isDown) dx -= 1;
    if (this.keys.D.isDown) dx += 1;
    if (this.keys.W.isDown) dy -= 1;
    if (this.keys.S.isDown) dy += 1;

    const slowed = this.scene.time.now < this.slowUntil;
    const speed = this.stats.speed * (slowed ? 0.5 : 1);

    if (dx === 0 && dy === 0) {
      this.setVelocity(0, 0);
    } else {
      const len = Math.hypot(dx, dy);
      this.setVelocity((dx / len) * speed, (dy / len) * speed);
    }
  }

  private handleShooting(time: number) {
    const pointer = this.scene.input.activePointer;
    if (!pointer.leftButtonDown()) return;
    if (time < this.lastShot + this.stats.fireRate) return;
    this.lastShot = time;

    const angle = Phaser.Math.Angle.Between(this.x, this.y, pointer.worldX, pointer.worldY);
    this.shootBolt(angle);

    // Chispa doble: segundo rayo con leve dispersión.
    if (Math.random() < this.stats.doubleShotChance) {
      this.shootBolt(angle + Phaser.Math.DegToRad(8));
    }
  }

  private shootBolt(angle: number) {
    const crit = Math.random() < this.stats.critChance;
    const dmg = crit ? this.stats.damage * this.stats.critMult : this.stats.damage;
    this.gs.fireBullet({
      x: this.x,
      y: this.y,
      angle,
      speed: 560,
      damage: dmg,
      maxDist: this.stats.range,
      owner: 'player',
      color: crit ? 0xffffff : 0xffe14d,
      crit
    });
  }

  private handleBurst(time: number) {
    if (!Phaser.Input.Keyboard.JustDown(this.keys.SPACE)) return;
    if (!this.burstReady(time)) return;
    this.lastBurst = time;
    this.energy = 0;
    this.gs.doThunderBurst(this.x, this.y, this.stats.burstRadius, this.stats.burstDamage);
  }

  // --- Daño -----------------------------------------------------------------
  /** Devuelve true si realmente recibió daño (no estaba invulnerable). */
  takeDamage(amount: number, time: number, slow = false): boolean {
    if (this.isInvulnerable(time)) return false;
    this.stats.hp -= amount;
    this.invulnUntil = time + 1000;
    if (slow) this.slowUntil = time + 1500;

    // Parpadeo durante la invulnerabilidad.
    this.scene.tweens.add({
      targets: this,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 4,
      onComplete: () => this.active && this.setAlpha(1)
    });
    return true;
  }

  isDead() {
    return this.stats.hp <= 0;
  }
}
