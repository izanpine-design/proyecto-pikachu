// ===========================================================================
// VictoryScene: se llega tras derrotar al jefe del Nivel 3 y entrar al portal.
// ===========================================================================

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../utils/constants';
import { createBaseStats, ITEMS } from '../data/items';
import { randomSeed } from '../utils/rng';

const F = 'monospace';

export class VictoryScene extends Phaser.Scene {
  constructor() {
    super('VictoryScene');
  }

  create(data: { inventory?: string[] }) {
    this.cameras.main.setBackgroundColor('#07140a');

    this.add
      .text(GAME_WIDTH / 2, 170, '¡VICTORIA!', { fontFamily: F, fontSize: '64px', color: '#9dff70' })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 240, 'Has superado los 3 niveles y derrotado al Espectro Final.', {
        fontFamily: F,
        fontSize: '18px',
        color: '#d6ffe0'
      })
      .setOrigin(0.5);

    // Resumen de objetos obtenidos en la run.
    const inv = data?.inventory ?? [];
    let summary = 'Run sin objetos.';
    if (inv.length) {
      const counts = new Map<string, number>();
      inv.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
      summary =
        'OBJETOS DE LA RUN\n' +
        [...counts.entries()]
          .map(([id, n]) => {
            const def = ITEMS.find((i) => i.id === id);
            return `· ${def?.name ?? id}${n > 1 ? ` x${n}` : ''}`;
          })
          .join('\n');
    }
    this.add
      .text(GAME_WIDTH / 2, 380, summary, { fontFamily: F, fontSize: '15px', color: '#bfe9c8', align: 'center', lineSpacing: 4 })
      .setOrigin(0.5);

    const again = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 80, '↻  CLICK o ENTER para jugar otra run', {
        fontFamily: F,
        fontSize: '20px',
        color: '#ffe14d'
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: again, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });

    const restart = () =>
      this.scene.start('GameScene', {
        levelIndex: 0,
        stats: createBaseStats(),
        inventory: [],
        seed: randomSeed()
      });
    this.input.once('pointerdown', restart);
    this.input.keyboard!.once('keydown-ENTER', restart);
  }
}
