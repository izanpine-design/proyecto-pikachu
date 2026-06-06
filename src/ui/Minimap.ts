// ===========================================================================
// Minimap: dibuja las salas DESCUBIERTAS del nivel y resalta la sala actual.
//
// - Sala visitada: cuadro relleno con el color de su tipo.
// - Sala conocida pero no visitada (hay una puerta hacia ella): solo contorno.
// - Sala actual: borde blanco brillante.
//
// Lee 'visited' de cada Room (que GameScene marca al entrar) y el grafo de
// puertas, así que se mantiene solo: basta llamarlo al cambiar de sala.
// ===========================================================================

import Phaser from 'phaser';
import { DEPTH, GAME_WIDTH, DIRS } from '../utils/constants';
import type { LevelMap, Room } from '../systems/RoomSystem';

const TYPE_COLORS: Record<string, number> = {
  start: 0x6fb1ff,
  normal: 0xd7d7d7,
  reward: 0xffd23f,
  boss: 0xff4d6d
};

interface Cell {
  gx: number;
  gy: number;
  room: Room;
  visited: boolean;
}

export class Minimap {
  private g: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.g = scene.add.graphics().setDepth(DEPTH.hud).setScrollFactor(0);
    this.label = scene
      .add.text(GAME_WIDTH / 2, 6, 'MAPA', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#9fb6c9'
      })
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.hud)
      .setScrollFactor(0);
  }

  render(map: LevelMap, current: Room) {
    const g = this.g;
    g.clear();

    const cell = 15;
    const gap = 7;
    const pitch = cell + gap;

    // Celdas a dibujar: visitadas + vecinas conocidas (con puerta) sin visitar.
    const cells = new Map<string, Cell>();
    for (const room of map.rooms.values()) {
      if (!room.visited) continue;
      cells.set(room.id, { gx: room.gx, gy: room.gy, room, visited: true });
      for (const dir of DIRS) {
        const nbId = room.doors[dir];
        if (!nbId) continue;
        const nb = map.rooms.get(nbId)!;
        if (nb.visited) continue;
        if (!cells.has(nb.id)) cells.set(nb.id, { gx: nb.gx, gy: nb.gy, room: nb, visited: false });
      }
    }
    if (cells.size === 0) return;

    // Límites de la cuadrícula para centrar el minimapa arriba.
    let minGx = Infinity;
    let minGy = Infinity;
    let maxGx = -Infinity;
    let maxGy = -Infinity;
    for (const c of cells.values()) {
      minGx = Math.min(minGx, c.gx);
      maxGx = Math.max(maxGx, c.gx);
      minGy = Math.min(minGy, c.gy);
      maxGy = Math.max(maxGy, c.gy);
    }
    const gridW = (maxGx - minGx + 1) * pitch - gap;
    const gridH = (maxGy - minGy + 1) * pitch - gap;
    const ox = Math.round(GAME_WIDTH / 2 - gridW / 2);
    const oy = 22;
    const pad = 8;

    const posOf = (gx: number, gy: number) => ({
      x: ox + (gx - minGx) * pitch,
      y: oy + (gy - minGy) * pitch
    });

    // Panel de fondo.
    g.fillStyle(0x05080d, 0.55);
    g.fillRoundedRect(ox - pad, oy - pad, gridW + pad * 2, gridH + pad * 2, 5);
    this.label.setY(oy - pad - 14);

    // Conectores entre salas (cada arista se dibuja una vez: solo E y S).
    g.fillStyle(0x4a5a6a, 0.9);
    for (const c of cells.values()) {
      const a = posOf(c.gx, c.gy);
      // Este
      if (cells.has(`${c.gx + 1},${c.gy}`) && c.room.doors['E']) {
        g.fillRect(a.x + cell, a.y + cell / 2 - 1.5, gap, 3);
      }
      // Sur
      if (cells.has(`${c.gx},${c.gy + 1}`) && c.room.doors['S']) {
        g.fillRect(a.x + cell / 2 - 1.5, a.y + cell, 3, gap);
      }
    }

    // Salas.
    for (const c of cells.values()) {
      const p = posOf(c.gx, c.gy);
      const isCurrent = c.room.id === current.id;
      if (c.visited) {
        const color = TYPE_COLORS[c.room.type] ?? 0xd7d7d7;
        g.fillStyle(color, isCurrent ? 1 : 0.75);
        g.fillRect(p.x, p.y, cell, cell);
        if (isCurrent) {
          g.lineStyle(2, 0xffffff, 1);
          g.strokeRect(p.x - 1, p.y - 1, cell + 2, cell + 2);
        }
      } else {
        // Sala conocida pero no visitada: contorno tenue.
        g.lineStyle(1, 0x7a8a99, 0.7);
        g.strokeRect(p.x + 1, p.y + 1, cell - 2, cell - 2);
      }
    }
  }
}
