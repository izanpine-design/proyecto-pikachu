// ===========================================================================
// GameScene: el "cerebro" de una run.
//
// No usa una escena por sala (sería costoso): las salas son DATOS que se
// montan/desmontan reusando los mismos grupos de físicas. Las estadísticas y
// el inventario se pasan entre niveles vía scene data -> persistencia roguelike
// dentro de la run; al morir, se pierden (muerte permanente).
// ===========================================================================

import Phaser from 'phaser';
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  WALL,
  ROOM_LEFT,
  ROOM_TOP,
  ROOM_RIGHT,
  ROOM_BOTTOM,
  ROOM_CENTER_X,
  ROOM_CENTER_Y,
  DOOR_SIZE,
  DEPTH,
  TEX,
  OPPOSITE,
  DIRS,
  type Dir
} from '../utils/constants';
import { RNG } from '../utils/rng';
import { createBaseStats, type PlayerStats } from '../data/items';
import { LevelSystem } from '../systems/LevelSystem';
import { RoomSystem, type LevelMap, type Room } from '../systems/RoomSystem';
import { ItemSystem } from '../systems/ItemSystem';
import { type LevelDef } from '../data/levels';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Boss } from '../entities/Boss';
import { Creature } from '../entities/Creature';
import { Projectile, type FireOpts } from '../entities/Projectile';
import { HUD } from '../ui/HUD';
import { Minimap } from '../ui/Minimap';

interface GameInit {
  levelIndex: number;
  stats: PlayerStats;
  inventory: string[];
  seed: number;
}

interface DoorEntry {
  dir: Dir;
  neighborId: string;
  rect: Phaser.GameObjects.Rectangle; // sirve de visual + cuerpo de overlap
}

export class GameScene extends Phaser.Scene {
  // --- Estado de la run ---
  private levelIndex = 0;
  private level!: LevelDef;
  private seed = 1;
  private baseRng!: RNG;
  private map!: LevelMap;
  private currentRoom!: Room;

  // --- Entidades / grupos ---
  player!: Player;
  private enemies!: Phaser.Physics.Arcade.Group;
  private playerBullets!: Phaser.Physics.Arcade.Group;
  private enemyBullets!: Phaser.Physics.Arcade.Group;
  private items!: Phaser.Physics.Arcade.Group;
  private exits!: Phaser.Physics.Arcade.Group;
  private obstacles!: Phaser.Physics.Arcade.StaticGroup;
  private hazards!: Phaser.Physics.Arcade.StaticGroup;
  private doorsGroup!: Phaser.Physics.Arcade.StaticGroup;

  private walls!: Phaser.GameObjects.Rectangle[];
  private floor!: Phaser.GameObjects.Rectangle;
  private doors: DoorEntry[] = [];
  private boss: Boss | null = null;

  private hud!: HUD;
  private minimap!: Minimap;
  private transitioning = false;
  private over = false;
  private staticAccum = 0;

  constructor() {
    super('GameScene');
  }

  init(data: Partial<GameInit>) {
    this.levelIndex = data.levelIndex ?? 0;
    this.seed = data.seed ?? 1234;
    // Stats persistentes de la run (o nuevas si es la primera escena).
    const stats = data.stats ?? createBaseStats();
    const inventory = data.inventory ?? [];
    this.registry.set('runStats', stats);
    this.registry.set('runInventory', inventory);
    this.over = false;
    this.transitioning = false;
    this.boss = null;
    this.doors = [];
  }

  create() {
    this.level = LevelSystem.get(this.levelIndex);
    // RNG por nivel derivado del seed de la run -> salas deterministas.
    this.baseRng = new RNG((this.seed ^ (this.levelIndex * 0x9e3779b1)) >>> 0);

    this.cameras.main.setBackgroundColor('#000');

    // Suelo y muros (persistentes; se recolorean por nivel).
    this.floor = this.add
      .rectangle(ROOM_LEFT, ROOM_TOP, ROOM_RIGHT - ROOM_LEFT, ROOM_BOTTOM - ROOM_TOP, this.level.floorColor)
      .setOrigin(0)
      .setDepth(DEPTH.floor);

    this.createWalls();

    // Grupos.
    this.enemies = this.physics.add.group();
    this.playerBullets = this.physics.add.group({ classType: Projectile, maxSize: 200 });
    this.enemyBullets = this.physics.add.group({ classType: Projectile, maxSize: 300 });
    this.items = this.physics.add.group();
    this.exits = this.physics.add.group();
    this.obstacles = this.physics.add.staticGroup();
    this.hazards = this.physics.add.staticGroup();
    this.doorsGroup = this.physics.add.staticGroup();

    // Jugador con las stats persistentes de la run.
    const stats = this.registry.get('runStats') as PlayerStats;
    const inventory = this.registry.get('runInventory') as string[];
    this.player = new Player(this, ROOM_CENTER_X, ROOM_CENTER_Y, stats, inventory);

    this.setupColliders();

    this.hud = new HUD(this);
    this.hud.setLevel(`NIVEL ${this.levelIndex + 1} · ${this.level.name}`);
    this.minimap = new Minimap(this);

    // Generar el mapa del nivel y entrar a la sala inicial.
    this.map = RoomSystem.generate(this.level, this.baseRng);
    this.goToRoom(this.map.startId, null);

    // Mensaje de inicio de nivel.
    this.flashBanner(`NIVEL ${this.levelIndex + 1}: ${this.level.name}`);
  }

  // =========================================================================
  // CONSTRUCCIÓN ESTÁTICA
  // =========================================================================
  private createWalls() {
    const c = this.level.wallColor;
    const mk = (x: number, y: number, w: number, h: number) =>
      this.add.rectangle(x, y, w, h, c).setOrigin(0).setDepth(DEPTH.obstacle);
    this.walls = [
      mk(0, 0, GAME_WIDTH, WALL),
      mk(0, GAME_HEIGHT - WALL, GAME_WIDTH, WALL),
      mk(0, 0, WALL, GAME_HEIGHT),
      mk(GAME_WIDTH - WALL, 0, WALL, GAME_HEIGHT)
    ];
    const wallGroup = this.physics.add.staticGroup();
    this.walls.forEach((w) => wallGroup.add(w));
    this.registry.set('wallGroup', wallGroup);
  }

  private setupColliders() {
    const wallGroup = this.registry.get('wallGroup') as Phaser.Physics.Arcade.StaticGroup;

    // Sólidos.
    this.physics.add.collider(this.player, wallGroup);
    this.physics.add.collider(this.player, this.obstacles);
    this.physics.add.collider(this.enemies, wallGroup);
    // Los fantasmas atraviesan obstáculos (processCallback los excluye).
    this.physics.add.collider(this.enemies, this.obstacles, undefined, (e) => !(e as Enemy).isGhost);

    // Balas mueren contra muros/obstáculos.
    const killBullet = (b: Phaser.GameObjects.GameObject) => (b as Projectile).kill();
    this.physics.add.overlap(this.playerBullets, wallGroup, killBullet as any);
    this.physics.add.overlap(this.playerBullets, this.obstacles, killBullet as any);
    this.physics.add.overlap(this.enemyBullets, wallGroup, killBullet as any);
    this.physics.add.overlap(this.enemyBullets, this.obstacles, killBullet as any);

    // Combate.
    this.physics.add.overlap(this.playerBullets, this.enemies, this.onBulletHitEnemy, undefined, this);
    this.physics.add.overlap(this.enemyBullets, this.player, this.onBulletHitPlayer, undefined, this);
    this.physics.add.overlap(this.player, this.enemies, this.onTouchEnemy, undefined, this);

    // Mundo.
    this.physics.add.overlap(this.player, this.hazards, this.onHazard, undefined, this);
    this.physics.add.overlap(this.player, this.items, this.onPickupItem, undefined, this);
    this.physics.add.overlap(this.player, this.exits, this.onEnterPortal, undefined, this);
    this.physics.add.overlap(this.player, this.doorsGroup, this.onDoor, undefined, this);
  }

  // =========================================================================
  // MONTAJE DE SALAS
  // =========================================================================
  private goToRoom(roomId: string, enterFrom: Dir | null) {
    this.transitioning = true;
    this.time.delayedCall(250, () => (this.transitioning = false));

    this.clearRoomContents();
    const room = this.map.rooms.get(roomId)!;
    room.visited = true;
    this.currentRoom = room;

    // Colocar al jugador en la puerta de entrada (o el centro si es el inicio).
    if (enterFrom) {
      const e = this.doorConfig(enterFrom).entry;
      this.player.setPosition(e.x, e.y);
    } else {
      this.player.setPosition(ROOM_CENTER_X, ROOM_CENTER_Y);
    }
    this.player.setVelocity(0, 0);

    this.buildObstacles(room);
    this.buildDoors(room);

    if (room.type === 'boss') {
      if (!room.cleared) {
        this.spawnBoss();
      } else {
        // Jefe ya derrotado: al re-entrar, vuelve a aparecer el portal de salida
        // (antes solo se generaba en el instante de la muerte -> quedabas atrapado).
        this.spawnPortal();
      }
    } else if (room.type === 'reward') {
      if (room.rewardItemId && !room.rewardTaken) this.spawnReward(room);
    } else if (!room.cleared) {
      this.spawnEnemies(room);
    }

    // Si entramos a una sala ya limpia, las puertas nacen abiertas.
    if (room.cleared) this.openDoors();
    else this.closeDoors();

    this.hud.setRoom(this.roomLabel(room));
    this.minimap.render(this.map, room);
  }

  private clearRoomContents() {
    this.enemies.clear(true, true);
    this.items.clear(true, true);
    this.exits.clear(true, true);
    this.obstacles.clear(true, true);
    this.hazards.clear(true, true);
    this.doorsGroup.clear(true, true);
    this.doors.forEach((d) => d.rect.destroy());
    this.doors = [];
    // Apagar balas en vuelo.
    (this.playerBullets.getChildren() as Projectile[]).forEach((b) => b.active && b.kill());
    (this.enemyBullets.getChildren() as Projectile[]).forEach((b) => b.active && b.kill());
    this.boss = null;
    this.hud.setBoss(null);
  }

  /** Obstáculos y peligros, deterministas por sala (mismo seed = mismo layout). */
  private buildObstacles(room: Room) {
    const rng = new RNG((this.seed ^ (room.gx * 73856093) ^ (room.gy * 19349663)) >>> 0);
    const count = rng.int(this.level.obstacleCount[0], this.level.obstacleCount[1]);

    const place = (): { x: number; y: number } | null => {
      for (let t = 0; t < 30; t++) {
        const x = rng.range(ROOM_LEFT + 90, ROOM_RIGHT - 90);
        const y = rng.range(ROOM_TOP + 90, ROOM_BOTTOM - 90);
        if (Phaser.Math.Distance.Between(x, y, ROOM_CENTER_X, ROOM_CENTER_Y) < 90) continue;
        let nearDoor = false;
        for (const dir of DIRS) {
          if (!room.doors[dir]) continue;
          const dc = this.doorConfig(dir);
          if (Phaser.Math.Distance.Between(x, y, dc.x, dc.y) < 120) nearDoor = true;
        }
        if (!nearDoor) return { x, y };
      }
      return null;
    };

    for (let i = 0; i < count; i++) {
      const p = place();
      if (!p) continue;
      const w = rng.int(36, 64);
      const h = rng.int(36, 64);
      const rock = this.add
        .rectangle(p.x, p.y, w, h, this.level.wallColor)
        .setStrokeStyle(2, 0x000000, 0.3)
        .setDepth(DEPTH.obstacle);
      this.obstacles.add(rock);
    }

    // Peligros (lava / trampas) en niveles que los tengan.
    if (this.level.hasHazards) {
      const hz = rng.int(1, 2);
      for (let i = 0; i < hz; i++) {
        const p = place();
        if (!p) continue;
        const w = rng.int(70, 120);
        const h = rng.int(40, 80);
        const lava = this.add
          .rectangle(p.x, p.y, w, h, this.level.hazardColor, 0.75)
          .setDepth(DEPTH.hazard);
        this.hazards.add(lava);
      }
    }
  }

  private buildDoors(room: Room) {
    for (const dir of DIRS) {
      const neighborId = room.doors[dir];
      if (!neighborId) continue;
      const dc = this.doorConfig(dir);
      const rect = this.add
        .rectangle(dc.x, dc.y, dc.w, dc.h, 0x552222)
        .setDepth(DEPTH.door);
      this.doorsGroup.add(rect);
      this.doors.push({ dir, neighborId, rect });
    }
  }

  private spawnEnemies(room: Room) {
    for (const key of room.enemyKeys) {
      const def = LevelSystem.scaledEnemy(key, this.level);
      const pos = this.randomSpawnAwayFromPlayer();
      this.enemies.add(new Enemy(this, pos.x, pos.y, def));
    }
  }

  private spawnBoss() {
    const b = new Boss(this, ROOM_CENTER_X, ROOM_TOP + 120, this.level.boss, this.levelIndex);
    this.enemies.add(b);
    this.boss = b;
    this.flashBanner(`¡JEFE!  ${this.level.boss.name}`, 0xff5577);
  }

  private spawnReward(room: Room) {
    const def = ItemSystem.byId(room.rewardItemId!)!;
    const item = this.items.create(ROOM_CENTER_X, ROOM_CENTER_Y, TEX.item) as Phaser.Physics.Arcade.Sprite;
    item.setTint(def.color).setDepth(DEPTH.item).setScale(1.3);
    item.setData('item', def);
    (item.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.tweens.add({ targets: item, scale: 1.6, duration: 600, yoyo: true, repeat: -1 });

    this.add
      .text(ROOM_CENTER_X, ROOM_CENTER_Y - 40, def.name, {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#ffe9a8'
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.item);
  }

  private spawnPortal() {
    const p = this.exits.create(ROOM_CENTER_X, ROOM_CENTER_Y, TEX.portal) as Phaser.Physics.Arcade.Sprite;
    p.setDepth(DEPTH.item);
    (p.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.tweens.add({ targets: p, angle: 360, duration: 3000, repeat: -1 });
    const msg = LevelSystem.isLast(this.levelIndex) ? 'Entra para GANAR' : 'Entra al siguiente nivel';
    this.add
      .text(ROOM_CENTER_X, ROOM_CENTER_Y - 48, msg, { fontFamily: 'monospace', fontSize: '13px', color: '#99f6ff' })
      .setOrigin(0.5)
      .setDepth(DEPTH.item);
  }

  // =========================================================================
  // PUERTAS
  // =========================================================================
  private doorConfig(dir: Dir): { x: number; y: number; w: number; h: number; entry: { x: number; y: number } } {
    switch (dir) {
      case 'N':
        return { x: ROOM_CENTER_X, y: WALL + 25, w: DOOR_SIZE, h: 50, entry: { x: ROOM_CENTER_X, y: WALL + 95 } };
      case 'S':
        return {
          x: ROOM_CENTER_X,
          y: GAME_HEIGHT - WALL - 25,
          w: DOOR_SIZE,
          h: 50,
          entry: { x: ROOM_CENTER_X, y: GAME_HEIGHT - WALL - 95 }
        };
      case 'E':
        return {
          x: GAME_WIDTH - WALL - 25,
          y: ROOM_CENTER_Y,
          w: 50,
          h: DOOR_SIZE,
          entry: { x: GAME_WIDTH - WALL - 95, y: ROOM_CENTER_Y }
        };
      case 'W':
        return { x: WALL + 25, y: ROOM_CENTER_Y, w: 50, h: DOOR_SIZE, entry: { x: WALL + 95, y: ROOM_CENTER_Y } };
    }
  }

  private openDoors() {
    this.doors.forEach((d) => {
      d.rect.setFillStyle(0x66ff99, 0.55);
      (d.rect.body as Phaser.Physics.Arcade.StaticBody).enable = true;
    });
  }

  private closeDoors() {
    this.doors.forEach((d) => {
      d.rect.setFillStyle(0x552222, 1);
      // Cuerpo activo igualmente, pero el handler ignora si la sala no está limpia.
    });
  }

  // =========================================================================
  // CALLBACKS DE COLISIÓN
  // =========================================================================
  private onBulletHitEnemy = (bulletObj: any, enemyObj: any) => {
    const b = bulletObj as Projectile;
    const e = enemyObj as Creature;
    if (!b.active || !e.active) return;
    if (e.untargetable) return; // fantasma desvanecido: la bala lo atraviesa

    b.kill();
    e.applyKnockback(b.x, b.y, 220, this.time.now);
    if (b.isCrit) this.floatText(e.x, e.y - 18, '¡CRIT!', '#ffffff');

    if (e.hurt(b.damage)) this.onCreatureDeath(e);
  };

  private onBulletHitPlayer = (_playerObj: any, bulletObj: any) => {
    const b = bulletObj as Projectile;
    if (!b.active) return;
    b.kill();
    if (this.player.takeDamage(b.damage, this.time.now, b.slow)) {
      this.cameras.main.shake(120, 0.006);
      if (this.player.isDead()) this.gameOver();
    }
  };

  private onTouchEnemy = (_playerObj: any, enemyObj: any) => {
    const e = enemyObj as Creature;
    if (!e.active || e.untargetable) return;
    if (this.player.takeDamage(e.touchDamage, this.time.now)) {
      this.cameras.main.shake(120, 0.006);
      if (this.player.isDead()) this.gameOver();
    }
  };

  private onHazard = () => {
    if (this.player.takeDamage(1, this.time.now)) {
      this.cameras.main.shake(100, 0.005);
      if (this.player.isDead()) this.gameOver();
    }
  };

  private onPickupItem = (_p: any, itemObj: any) => {
    const item = itemObj as Phaser.Physics.Arcade.Sprite;
    const def = item.getData('item');
    if (!def) return;
    def.apply(this.player.stats);
    this.player.inventory.push(def.id);
    if (this.currentRoom.type === 'reward') this.currentRoom.rewardTaken = true;
    this.floatText(item.x, item.y - 20, def.name, '#ffe9a8');
    item.destroy();
  };

  private onEnterPortal = () => {
    if (this.transitioning) return;
    this.transitioning = true;
    if (LevelSystem.isLast(this.levelIndex)) {
      this.scene.start('VictoryScene', { inventory: this.player.inventory });
    } else {
      // Avanzar de nivel conservando stats e inventario.
      this.scene.start('GameScene', {
        levelIndex: this.levelIndex + 1,
        stats: this.player.stats,
        inventory: this.player.inventory,
        seed: this.seed
      });
    }
  };

  private onDoor = (_p: any, doorObj: any) => {
    if (this.transitioning || !this.currentRoom.cleared) return;
    const entry = this.doors.find((d) => d.rect === doorObj);
    if (!entry) return;
    this.goToRoom(entry.neighborId, OPPOSITE[entry.dir]);
  };

  // =========================================================================
  // MUERTE / RECOMPENSAS / BURST
  // =========================================================================
  private onCreatureDeath(e: Creature) {
    this.player.addEnergy(e.energyReward);
    this.deathFx(e.x, e.y, (e as Enemy).def?.color ?? 0xffffff);
    const wasBoss = e === this.boss;
    e.destroy();
    if (wasBoss) {
      this.boss = null;
      this.hud.setBoss(null);
      this.flashBanner('¡JEFE DERROTADO!', 0x9dff70);
    }
  }

  /** Thunder Burst: daña en área a todos los enemigos cercanos. */
  doThunderBurst(x: number, y: number, radius: number, damage: number) {
    // Onda visual.
    const ring = this.add.circle(x, y, 10, 0xffe14d, 0.4).setDepth(DEPTH.fx);
    this.tweens.add({
      targets: ring,
      radius,
      alpha: 0,
      duration: 350,
      onComplete: () => ring.destroy()
    });
    this.cameras.main.shake(150, 0.004);

    (this.enemies.getChildren() as Creature[]).forEach((e) => {
      if (!e.active) return;
      if (Phaser.Math.Distance.Between(x, y, e.x, e.y) <= radius) {
        e.applyKnockback(x, y, 320, this.time.now);
        if (e.hurt(damage)) this.onCreatureDeath(e);
      }
    });
  }

  fireBullet(opts: FireOpts) {
    const group = opts.owner === 'player' ? this.playerBullets : this.enemyBullets;
    const b = group.get(opts.x, opts.y) as Projectile | null;
    if (!b) return;
    b.fire(opts);
  }

  // =========================================================================
  // BUCLE PRINCIPAL
  // =========================================================================
  update(time: number, delta: number) {
    if (this.over) return;
    this.hud.refresh(this.player);

    // Barra de vida del jefe.
    if (this.boss && this.boss.active) {
      this.hud.setBoss({ hp: this.boss.hp, maxHp: this.boss.maxHp, name: this.boss.def.name });
    }

    // Campo estático (daño pasivo en área alrededor del jugador).
    if (this.player.stats.staticFieldDps > 0) {
      this.staticAccum += delta;
      if (this.staticAccum >= 200) {
        const dmg = (this.player.stats.staticFieldDps * this.staticAccum) / 1000;
        this.staticAccum = 0;
        (this.enemies.getChildren() as Creature[]).forEach((e) => {
          if (e.active && !e.untargetable && Phaser.Math.Distance.Between(this.player.x, this.player.y, e.x, e.y) < 95) {
            if (e.hurt(dmg)) this.onCreatureDeath(e);
          }
        });
      }
    }

    // ¿Sala limpia? -> abrir puertas y, si es la del jefe, sacar el portal.
    if (!this.currentRoom.cleared && this.enemies.countActive(true) === 0) {
      this.currentRoom.cleared = true;
      this.openDoors();
      if (this.currentRoom.type === 'boss') {
        this.spawnPortal();
      } else {
        this.flashBanner('¡Sala despejada!', 0x9dff70, 700);
      }
    }
  }

  private gameOver() {
    if (this.over) return;
    this.over = true;
    this.player.setVelocity(0, 0);
    this.cameras.main.shake(250, 0.01);
    this.time.delayedCall(450, () =>
      this.scene.start('GameOverScene', {
        levelIndex: this.levelIndex,
        levelName: this.level.name
      })
    );
  }

  // =========================================================================
  // HELPERS
  // =========================================================================
  private randomSpawnAwayFromPlayer(): { x: number; y: number } {
    for (let t = 0; t < 30; t++) {
      const x = Phaser.Math.Between(ROOM_LEFT + 60, ROOM_RIGHT - 60);
      const y = Phaser.Math.Between(ROOM_TOP + 60, ROOM_BOTTOM - 60);
      if (Phaser.Math.Distance.Between(x, y, this.player.x, this.player.y) > 170) return { x, y };
    }
    return { x: ROOM_CENTER_X, y: ROOM_TOP + 80 };
  }

  private roomLabel(room: Room): string {
    const names: Record<string, string> = {
      start: 'Sala inicial',
      normal: 'Sala de combate',
      reward: 'Sala de recompensa',
      boss: 'Sala del jefe'
    };
    return `${names[room.type]} (${room.gx},${room.gy})`;
  }

  private floatText(x: number, y: number, msg: string, color: string) {
    const t = this.add
      .text(x, y, msg, { fontFamily: 'monospace', fontSize: '13px', color })
      .setOrigin(0.5)
      .setDepth(DEPTH.fx);
    this.tweens.add({ targets: t, y: y - 28, alpha: 0, duration: 700, onComplete: () => t.destroy() });
  }

  private deathFx(x: number, y: number, color: number) {
    for (let i = 0; i < 6; i++) {
      const p = this.add.image(x, y, TEX.particle).setTint(color).setDepth(DEPTH.fx);
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const d = Phaser.Math.Between(18, 40);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        alpha: 0,
        duration: 320,
        onComplete: () => p.destroy()
      });
    }
  }

  private flashBanner(text: string, color = 0xffe14d, dur = 1400) {
    const hex = '#' + color.toString(16).padStart(6, '0');
    // Centrado en pantalla para no solaparse con el minimapa (arriba-centro).
    const t = this.add
      .text(ROOM_CENTER_X, 180, text, { fontFamily: 'monospace', fontSize: '28px', color: hex })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud)
      .setScrollFactor(0);
    this.tweens.add({ targets: t, alpha: 0, y: 160, delay: dur - 500, duration: 500, onComplete: () => t.destroy() });
  }
}
