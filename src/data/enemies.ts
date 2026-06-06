// ===========================================================================
// Definición de ENEMIGOS (datos puros). La IA real vive en entities/Enemy.ts,
// que lee 'behavior' para decidir cómo actuar.
//
// PUBLICACIÓN: los nombres/colores evocan Pokémon. Para publicar, cambia
// 'name' y 'color' (los sprites ya son placeholders generados por código).
// ===========================================================================

export type EnemyBehavior =
  | 'chase' // corre en línea recta hacia el jugador
  | 'erratic' // zigzag rápido (Zubat)
  | 'shooter' // mantiene distancia y dispara (Charmander)
  | 'sower' // dispara semillas que ralentizan (Bulbasaur)
  | 'tank' // lento, mucha vida, dispara lento (Squirtle)
  | 'ghost'; // atraviesa obstáculos, parpadea (Gastly)

export interface EnemyDef {
  key: string;
  name: string;
  color: number;
  radius: number;
  hp: number;
  speed: number;
  touchDamage: number; // daño al jugador por contacto
  behavior: EnemyBehavior;
  energyReward: number; // energía de Thunder Burst que da al morir
  // Campos opcionales para enemigos a distancia:
  ranged?: boolean;
  projectileColor?: number;
  projectileSpeed?: number;
  projectileDamage?: number;
  fireRate?: number; // ms entre disparos
  slowOnHit?: boolean; // el proyectil ralentiza al jugador (Bulbasaur)
  ghostFlicker?: boolean; // aparece/desaparece (Gastly)
}

export const ENEMIES: Record<string, EnemyDef> = {
  rattata: {
    key: 'rattata',
    name: 'Rattata',
    color: 0xa37b5a,
    radius: 13,
    hp: 6,
    speed: 110,
    touchDamage: 1,
    behavior: 'chase',
    energyReward: 8
  },
  zubat: {
    key: 'zubat',
    name: 'Zubat',
    color: 0x6a5acd,
    radius: 11,
    hp: 4,
    speed: 165,
    touchDamage: 1,
    behavior: 'erratic',
    energyReward: 9
  },
  charmander: {
    key: 'charmander',
    name: 'Charmander',
    color: 0xff7733,
    radius: 14,
    hp: 8,
    speed: 80,
    touchDamage: 1,
    behavior: 'shooter',
    energyReward: 14,
    ranged: true,
    projectileColor: 0xff5522,
    projectileSpeed: 240,
    projectileDamage: 1,
    fireRate: 1500
  },
  bulbasaur: {
    key: 'bulbasaur',
    name: 'Bulbasaur',
    color: 0x4caf6a,
    radius: 15,
    hp: 9,
    speed: 70,
    touchDamage: 1,
    behavior: 'sower',
    energyReward: 14,
    ranged: true,
    projectileColor: 0x88dd55,
    projectileSpeed: 200,
    projectileDamage: 1,
    fireRate: 1800,
    slowOnHit: true
  },
  squirtle: {
    key: 'squirtle',
    name: 'Squirtle',
    color: 0x3a86ff,
    radius: 17,
    hp: 16,
    speed: 55,
    touchDamage: 1,
    behavior: 'tank',
    energyReward: 18,
    ranged: true,
    projectileColor: 0x66c2ff,
    projectileSpeed: 150,
    projectileDamage: 2,
    fireRate: 2200
  },
  gastly: {
    key: 'gastly',
    name: 'Gastly',
    color: 0x8a4fff,
    radius: 16,
    hp: 7,
    speed: 130,
    touchDamage: 1,
    behavior: 'ghost',
    energyReward: 16,
    ghostFlicker: true
  }
};
