// ===========================================================================
// GameOverScene: muerte permanente. Reinicia una run nueva desde cero.
// ===========================================================================

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../utils/constants';
import { createBaseStats } from '../data/items';
import { randomSeed } from '../utils/rng';

const F = 'monospace';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  create(data: { levelIndex: number; levelName: string }) {
    this.cameras.main.setBackgroundColor('#1a0707');

    this.add
      .text(GAME_WIDTH / 2, 200, 'GAME OVER', { fontFamily: F, fontSize: '64px', color: '#ff4d6d' })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 280, `Caíste en el Nivel ${(data?.levelIndex ?? 0) + 1}: ${data?.levelName ?? '—'}`, {
        fontFamily: F,
        fontSize: '18px',
        color: '#ffd6dd'
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 320, 'La run se ha perdido (muerte permanente).', {
        fontFamily: F,
        fontSize: '14px',
        color: '#aa8888'
      })
      .setOrigin(0.5);

    const retry = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 120, '↻  CLICK o ENTER para una nueva run', {
        fontFamily: F,
        fontSize: '20px',
        color: '#9dff70'
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: retry, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });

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
