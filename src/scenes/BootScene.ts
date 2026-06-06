// ===========================================================================
// BootScene: genera TODAS las texturas con Graphics (placeholders).
// Así el juego arranca sin descargar ni incluir ningún asset externo,
// evitando cualquier problema de propiedad intelectual.
//
// PUBLICACIÓN: para usar sprites propios reales, carga aquí imágenes con
// this.load.image('tex_player', 'ruta.png') en lugar de dibujarlas.
// ===========================================================================

import Phaser from 'phaser';
import { TEX } from '../utils/constants';
import { ENEMIES } from '../data/enemies';
import { LEVELS } from '../data/levels';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    // Proyectiles, ítem, partícula (blancos -> se tiñen al usarse).
    this.circleTex(TEX.bulletPlayer, 5, 0xffffff);
    this.circleTex(TEX.bulletEnemy, 6, 0xffffff);
    this.circleTex(TEX.item, 11, 0xffffff, 0xffffff);
    this.circleTex(TEX.particle, 4, 0xffffff);

    // Un círculo por tipo de enemigo (con su color).
    for (const def of Object.values(ENEMIES)) {
      this.circleTex(`tex_enemy_${def.key}`, def.radius, def.color, 0x000000);
    }

    // Un círculo por jefe (uno por nivel).
    for (const lvl of LEVELS) {
      this.circleTex(`tex_boss_${lvl.index}`, lvl.boss.radius, lvl.boss.color, 0xffffff);
    }

    this.makePlayerTexture();
    this.makePortalTexture();

    this.scene.start('MenuScene');
  }

  /** Crea una textura circular sólida (con contorno opcional). */
  private circleTex(key: string, radius: number, color: number, outline?: number) {
    const d = radius * 2;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(color, 1).fillCircle(radius, radius, radius);
    if (outline !== undefined) g.lineStyle(2, outline, 0.5).strokeCircle(radius, radius, radius - 1);
    g.generateTexture(key, d, d);
    g.destroy();
  }

  /** "Pikachu" placeholder: cuerpo amarillo, orejas, mejillas y ojos. */
  private makePlayerTexture() {
    const S = 40;
    const c = S / 2;
    const g = this.make.graphics({ x: 0, y: 0 }, false);

    // Orejas (triángulos con punta negra).
    g.fillStyle(0xf6d02f, 1);
    g.fillTriangle(c - 12, 6, c - 4, 0, c - 2, 12);
    g.fillTriangle(c + 12, 6, c + 4, 0, c + 2, 12);
    g.fillStyle(0x222222, 1);
    g.fillTriangle(c - 9, 2, c - 5, 0, c - 4, 6);
    g.fillTriangle(c + 9, 2, c + 5, 0, c + 4, 6);

    // Cuerpo.
    g.fillStyle(0xf6d02f, 1).fillCircle(c, c + 2, 15);
    g.lineStyle(2, 0xb8930f, 1).strokeCircle(c, c + 2, 15);

    // Mejillas.
    g.fillStyle(0xff5a4d, 1);
    g.fillCircle(c - 9, c + 4, 3.5);
    g.fillCircle(c + 9, c + 4, 3.5);

    // Ojos.
    g.fillStyle(0x222222, 1);
    g.fillCircle(c - 5, c - 1, 2.2);
    g.fillCircle(c + 5, c - 1, 2.2);

    g.generateTexture(TEX.player, S, S);
    g.destroy();
  }

  /** Portal de salida de nivel: anillo cian. */
  private makePortalTexture() {
    const r = 28;
    const g = this.make.graphics({ x: 0, y: 0 }, false);
    g.fillStyle(0x00121a, 1).fillCircle(r, r, r);
    g.fillStyle(0x00e5ff, 0.85).fillCircle(r, r, r - 6);
    g.fillStyle(0x002a33, 1).fillCircle(r, r, r - 13);
    g.lineStyle(3, 0x99f6ff, 1).strokeCircle(r, r, r - 2);
    g.generateTexture(TEX.portal, r * 2, r * 2);
    g.destroy();
  }
}
