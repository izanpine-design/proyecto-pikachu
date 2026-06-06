// ===========================================================================
// RoomSystem: genera el GRAFO de salas de un nivel de forma procedural.
//
// No dibuja nada (independiente de Phaser). Solo produce datos que GameScene
// luego "monta". Usa el RNG semillado -> el mismo seed da el mismo mapa.
//
// Layout: random-walk sobre una cuadrícula -> blob conexo de salas. Luego
// asigna tipos: inicio, normales, una de recompensa y la del jefe (la más
// lejana del inicio).
// ===========================================================================

import { RNG } from '../utils/rng';
import { DIRS, DIR_DELTA, OPPOSITE, type Dir } from '../utils/constants';
import type { LevelDef } from '../data/levels';
import { ITEMS } from '../data/items';

export type RoomType = 'start' | 'normal' | 'reward' | 'boss';

export interface Room {
  id: string;
  gx: number;
  gy: number;
  type: RoomType;
  /** dir -> id de la sala vecina conectada por una puerta. */
  doors: Partial<Record<Dir, string>>;
  cleared: boolean;
  visited: boolean;
  /** Claves de enemigos a spawnear (salas normales). */
  enemyKeys: string[];
  /** id de ítem de recompensa (salas de recompensa). */
  rewardItemId?: string;
  /** ¿Ya se entregó la recompensa? */
  rewardTaken: boolean;
}

export interface LevelMap {
  rooms: Map<string, Room>;
  startId: string;
  bossId: string;
}

const keyOf = (x: number, y: number) => `${x},${y}`;

export class RoomSystem {
  static generate(level: LevelDef, rng: RNG): LevelMap {
    const totalRooms = 1 /*start*/ + level.normalRooms + 1 /*reward*/ + 1 /*boss*/;

    // --- 1) Colocar celdas mediante random walk conexo ---------------------
    const cells = new Map<string, { gx: number; gy: number }>();
    cells.set(keyOf(0, 0), { gx: 0, gy: 0 });

    let safety = 0;
    while (cells.size < totalRooms && safety++ < 2000) {
      const list = Array.from(cells.values());
      const from = rng.pick(list);
      const dir = rng.pick(DIRS);
      const nx = from.gx + DIR_DELTA[dir].x;
      const ny = from.gy + DIR_DELTA[dir].y;
      const k = keyOf(nx, ny);
      if (!cells.has(k)) cells.set(k, { gx: nx, gy: ny });
    }

    // --- 2) Crear las Room a partir de las celdas --------------------------
    const rooms = new Map<string, Room>();
    for (const c of cells.values()) {
      rooms.set(keyOf(c.gx, c.gy), {
        id: keyOf(c.gx, c.gy),
        gx: c.gx,
        gy: c.gy,
        type: 'normal',
        doors: {},
        cleared: false,
        visited: false,
        enemyKeys: [],
        rewardTaken: false
      });
    }

    // --- 3) Conectar puertas entre celdas adyacentes existentes ------------
    for (const room of rooms.values()) {
      for (const dir of DIRS) {
        const nk = keyOf(room.gx + DIR_DELTA[dir].x, room.gy + DIR_DELTA[dir].y);
        if (rooms.has(nk)) room.doors[dir] = nk;
      }
    }

    // --- 4) Asignar tipos ---------------------------------------------------
    const startId = keyOf(0, 0);
    rooms.get(startId)!.type = 'start';
    rooms.get(startId)!.cleared = true; // la sala de inicio nace despejada

    // Jefe: la sala más lejana del inicio (BFS por nº de puertas).
    const bossId = RoomSystem.farthestRoom(rooms, startId);
    const bossRoom = rooms.get(bossId)!;
    bossRoom.type = 'boss';

    // Recompensa: una sala normal aleatoria (ni inicio ni jefe).
    const candidates = Array.from(rooms.values()).filter(
      (r) => r.type === 'normal' && r.id !== startId && r.id !== bossId
    );
    if (candidates.length > 0) {
      const rewardRoom = rng.pick(candidates);
      rewardRoom.type = 'reward';
      rewardRoom.cleared = true; // sin enemigos
      rewardRoom.rewardItemId = rng.pick(ITEMS).id;
    }

    // --- 5) Poblar enemigos de salas normales ------------------------------
    for (const room of rooms.values()) {
      if (room.type !== 'normal') continue;
      const count = rng.int(level.enemiesPerRoom[0], level.enemiesPerRoom[1]);
      for (let i = 0; i < count; i++) {
        room.enemyKeys.push(rng.pick(level.enemyPool));
      }
    }

    return { rooms, startId, bossId };
  }

  /** BFS desde startId; devuelve el id de la sala más lejana (más puertas). */
  private static farthestRoom(rooms: Map<string, Room>, startId: string): string {
    const dist = new Map<string, number>([[startId, 0]]);
    const queue = [startId];
    let far = startId;
    let farD = 0;
    while (queue.length) {
      const id = queue.shift()!;
      const d = dist.get(id)!;
      if (d > farD) {
        farD = d;
        far = id;
      }
      const room = rooms.get(id)!;
      for (const dir of DIRS) {
        const nb = room.doors[dir];
        if (nb && !dist.has(nb)) {
          dist.set(nb, d + 1);
          queue.push(nb);
        }
      }
    }
    return far;
  }
}
