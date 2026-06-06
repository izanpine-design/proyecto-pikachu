// ===========================================================================
// HUD: capa de interfaz fija a la cámara. Desacoplada de la lógica: solo lee
// el estado del Player y del nivel y lo pinta.
// ===========================================================================

import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH, GAME_HEIGHT } from '../utils/constants';
import { ITEMS } from '../data/items';
import type { Player } from '../entities/Player';

const F = { fontFamily: 'monospace', color: '#ffffff' };

export class HUD {
  private scene: Phaser.Scene;
  private g: Phaser.GameObjects.Graphics;
  private hpText: Phaser.GameObjects.Text;
  private statsText: Phaser.GameObjects.Text;
  private levelText: Phaser.GameObjects.Text;
  private burstText: Phaser.GameObjects.Text;
  private itemsText: Phaser.GameObjects.Text;
  private bossName?: Phaser.GameObjects.Text;

  private levelName = '';
  private roomLabel = '';
  private bossRef?: { hp: number; maxHp: number; name: string } | null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.g = scene.add.graphics().setDepth(DEPTH.hud).setScrollFactor(0);

    this.hpText = scene.add.text(16, 12, '', { ...F, fontSize: '16px' });
    this.levelText = scene.add.text(GAME_WIDTH - 16, 12, '', { ...F, fontSize: '14px' }).setOrigin(1, 0);
    this.statsText = scene.add.text(16, 56, '', { ...F, fontSize: '12px', color: '#cfe9ff' });
    this.burstText = scene.add.text(16, GAME_HEIGHT - 26, '', { ...F, fontSize: '13px' });
    this.itemsText = scene
      .add.text(GAME_WIDTH - 16, 36, '', { ...F, fontSize: '11px', color: '#ffe9a8', align: 'right' })
      .setOrigin(1, 0);

    [this.hpText, this.levelText, this.statsText, this.burstText, this.itemsText].forEach((t) =>
      t.setDepth(DEPTH.hud).setScrollFactor(0)
    );
  }

  setLevel(name: string) {
    this.levelName = name;
  }
  setRoom(label: string) {
    this.roomLabel = label;
  }
  setBoss(boss: { hp: number; maxHp: number; name: string } | null) {
    this.bossRef = boss;
    if (!boss && this.bossName) {
      this.bossName.destroy();
      this.bossName = undefined;
    }
  }

  refresh(player: Player) {
    const s = player.stats;

    // Texto de vida + barra.
    this.hpText.setText(`VIDA  ${Math.max(0, Math.ceil(s.hp))} / ${s.maxHp}`);

    this.statsText.setText(
      [
        `DAÑO ${s.damage.toFixed(0)}   VEL ${s.speed.toFixed(0)}   CAD ${(1000 / s.fireRate).toFixed(1)}/s`,
        `ALC ${s.range.toFixed(0)}   CRIT ${(s.critChance * 100).toFixed(0)}%`
      ].join('\n')
    );

    this.levelText.setText(`${this.levelName}\n${this.roomLabel}`);

    const ready = player.burstReady(this.scene.time.now);
    this.burstText.setText(
      ready ? '⚡ THUNDER BURST: LISTO (ESPACIO)' : `⚡ Burst cargando…  ${Math.floor(player.energyFrac * 100)}%`
    );
    this.burstText.setColor(ready ? '#ffe14d' : '#88ccff');

    // Inventario (nombres legibles a partir de ids).
    if (player.inventory.length) {
      const counts = new Map<string, number>();
      player.inventory.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
      const lines = [...counts.entries()].map(([id, n]) => {
        const def = ITEMS.find((i) => i.id === id);
        return `${def?.name ?? id}${n > 1 ? ` x${n}` : ''}`;
      });
      this.itemsText.setText('OBJETOS\n' + lines.join('\n'));
    } else {
      this.itemsText.setText('');
    }

    this.drawBars(player);
  }

  private drawBars(player: Player) {
    const s = player.stats;
    this.g.clear();

    // Barra de vida.
    const hpW = 200;
    const hpFrac = Phaser.Math.Clamp(s.hp / s.maxHp, 0, 1);
    this.g.fillStyle(0x331111, 1).fillRect(16, 32, hpW, 12);
    this.g.fillStyle(0xff4d6d, 1).fillRect(16, 32, hpW * hpFrac, 12);
    this.g.lineStyle(1, 0xffffff, 0.4).strokeRect(16, 32, hpW, 12);

    // Barra de energía del Burst.
    const enW = 220;
    this.g.fillStyle(0x10202b, 1).fillRect(16, GAME_HEIGHT - 44, enW, 10);
    this.g.fillStyle(0x55ccff, 1).fillRect(16, GAME_HEIGHT - 44, enW * player.energyFrac, 10);
    this.g.lineStyle(1, 0xffffff, 0.4).strokeRect(16, GAME_HEIGHT - 44, enW, 10);

    // Barra de vida del jefe (centrada arriba).
    if (this.bossRef && this.bossRef.hp > 0) {
      const bw = 520;
      const bx = (GAME_WIDTH - bw) / 2;
      const frac = Phaser.Math.Clamp(this.bossRef.hp / this.bossRef.maxHp, 0, 1);
      this.g.fillStyle(0x220011, 1).fillRect(bx, GAME_HEIGHT - 70, bw, 16);
      this.g.fillStyle(0xff2e63, 1).fillRect(bx, GAME_HEIGHT - 70, bw * frac, 16);
      this.g.lineStyle(2, 0xffffff, 0.6).strokeRect(bx, GAME_HEIGHT - 70, bw, 16);
      if (!this.bossName) {
        this.bossName = this.scene
          .add.text(GAME_WIDTH / 2, GAME_HEIGHT - 88, this.bossRef.name, { ...F, fontSize: '15px', color: '#ff8fb0' })
          .setOrigin(0.5)
          .setDepth(DEPTH.hud)
          .setScrollFactor(0);
      }
    }
  }
}
