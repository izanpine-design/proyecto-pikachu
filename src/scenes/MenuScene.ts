// ===========================================================================
// MenuScene: pantalla de inicio. Click o ENTER para empezar una run nueva.
// ===========================================================================

import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, TEX } from '../utils/constants';
import { createBaseStats } from '../data/items';
import { randomSeed } from '../utils/rng';

const F = 'monospace';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    this.cameras.main.setBackgroundColor('#0c0c16');

    this.add
      .text(GAME_WIDTH / 2, 140, 'PIKA ROGUELIKE', {
        fontFamily: F,
        fontSize: '52px',
        color: '#ffe14d'
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 195, 'Prototipo fan-game · placeholders · sin assets oficiales', {
        fontFamily: F,
        fontSize: '14px',
        color: '#8899aa'
      })
      .setOrigin(0.5);

    // Pequeña demo del sprite del jugador.
    this.add.image(GAME_WIDTH / 2, 280, TEX.player).setScale(3);

    const controls = [
      'CONTROLES',
      'Moverse:  W A S D',
      'Apuntar:  ratón',
      'Disparar rayo:  click izquierdo',
      'Thunder Burst:  ESPACIO',
      '',
      'Atraviesa 3 niveles, derrota al jefe final.',
      'Las puertas se abren al limpiar la sala.'
    ];
    this.add
      .text(GAME_WIDTH / 2, 420, controls.join('\n'), {
        fontFamily: F,
        fontSize: '16px',
        color: '#cfe9ff',
        align: 'center',
        lineSpacing: 6
      })
      .setOrigin(0.5);

    const start = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 60, '▶  CLICK o ENTER para jugar', {
        fontFamily: F,
        fontSize: '22px',
        color: '#9dff70'
      })
      .setOrigin(0.5);

    this.tweens.add({ targets: start, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });

    const begin = () => this.startRun();
    this.input.once('pointerdown', begin);
    this.input.keyboard!.once('keydown-ENTER', begin);
  }

  private startRun() {
    this.scene.start('GameScene', {
      levelIndex: 0,
      stats: createBaseStats(),
      inventory: [],
      seed: randomSeed()
    });
  }
}
