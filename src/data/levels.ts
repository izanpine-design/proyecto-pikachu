// ===========================================================================
// Definición de NIVELES y JEFES.
// Cada nivel declara su ambientación, el "pool" de enemigos que pueden
// aparecer, cuántas salas tiene y su escalado de dificultad.
// ===========================================================================

import type { EnemyBehavior } from './enemies';

export interface BossDef {
  name: string;
  color: number;
  radius: number;
  hp: number;
  speed: number;
  touchDamage: number;
  /** Ataques que el jefe ciclará por fases. Implementados en entities/Boss.ts */
  attacks: ('spread' | 'aimed' | 'nova' | 'charge')[];
  phases: number; // nº de fases (cambian al bajar de umbrales de vida)
  energyReward: number;
}

export interface LevelDef {
  index: number;
  name: string;
  floorColor: number;
  wallColor: number;
  hazardColor: number; // color de lava/trampas
  enemyPool: string[]; // claves de ENEMIES
  obstacleCount: [number, number]; // [min, max] obstáculos por sala
  hasHazards: boolean; // lava/trampas que dañan al pisar
  ghostWalls: boolean; // algunos enemigos atraviesan obstáculos
  enemiesPerRoom: [number, number]; // [min, max]
  normalRooms: number; // salas normales (además de inicio/recompensa/jefe)
  difficulty: number; // multiplicador de vida/daño de enemigos
  boss: BossDef;
}

export const LEVELS: LevelDef[] = [
  {
    index: 0,
    name: 'Bosque Inicial',
    floorColor: 0x1d2f1d,
    wallColor: 0x40603a,
    hazardColor: 0x2e7d32,
    enemyPool: ['rattata', 'zubat', 'bulbasaur'],
    obstacleCount: [2, 4],
    hasHazards: false,
    ghostWalls: false,
    enemiesPerRoom: [2, 3],
    normalRooms: 3,
    difficulty: 1.0,
    boss: {
      name: 'Tronco Guardián',
      color: 0x6d4c2f,
      radius: 40,
      hp: 90,
      speed: 60,
      touchDamage: 2,
      attacks: ['aimed', 'spread'],
      phases: 2,
      energyReward: 60
    }
  },
  {
    index: 1,
    name: 'Cueva Volcánica',
    floorColor: 0x2a1410,
    wallColor: 0x5a2d23,
    hazardColor: 0xff5722, // lava
    enemyPool: ['charmander', 'zubat', 'squirtle', 'rattata'],
    obstacleCount: [3, 5],
    hasHazards: true,
    ghostWalls: false,
    enemiesPerRoom: [3, 4],
    normalRooms: 4,
    difficulty: 1.4,
    boss: {
      name: 'Salamandra Ígnea',
      color: 0xff4422,
      radius: 44,
      hp: 160,
      speed: 80,
      touchDamage: 2,
      attacks: ['spread', 'aimed', 'charge'],
      phases: 2,
      energyReward: 80
    }
  },
  {
    index: 2,
    name: 'Torre Fantasma',
    floorColor: 0x16121f,
    wallColor: 0x342a4a,
    hazardColor: 0x7e57c2, // trampas espectrales
    enemyPool: ['gastly', 'squirtle', 'charmander', 'zubat'],
    obstacleCount: [3, 6],
    hasHazards: true,
    ghostWalls: true,
    enemiesPerRoom: [4, 5],
    normalRooms: 5,
    difficulty: 1.9,
    boss: {
      name: 'Espectro Final',
      color: 0xb14cff,
      radius: 48,
      hp: 260,
      speed: 95,
      touchDamage: 3,
      attacks: ['nova', 'spread', 'aimed', 'charge'],
      phases: 3,
      energyReward: 100
    }
  }
];

export const TOTAL_LEVELS = LEVELS.length;

// Re-export para conveniencia de consumidores.
export type { EnemyBehavior };
