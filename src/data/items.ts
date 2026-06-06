// ===========================================================================
// Definición de estadísticas del jugador e ÍTEMS (mejoras).
//
// PlayerStats vive aquí porque los ítems son funciones que la modifican.
// Añadir un ítem nuevo = añadir un objeto a ITEMS. Cero cambios de lógica.
// ===========================================================================

export interface PlayerStats {
  maxHp: number;
  hp: number;
  damage: number; // daño base por rayo
  speed: number; // px/s
  fireRate: number; // ms entre disparos (MENOR = más rápido)
  range: number; // alcance de los proyectiles en px
  critChance: number; // 0..1
  critMult: number; // multiplicador de daño crítico
  burstCooldown: number; // ms de recarga de Thunder Burst
  burstRadius: number; // radio del Thunder Burst
  burstDamage: number; // daño del Thunder Burst
  doubleShotChance: number; // prob. de disparar 2 rayos
  staticFieldDps: number; // daño pasivo/s a enemigos cercanos (0 = desactivado)
}

/** Estadísticas iniciales de Pikachu. Punto único de balanceo. */
export function createBaseStats(): PlayerStats {
  return {
    maxHp: 6,
    hp: 6,
    damage: 3,
    speed: 220,
    fireRate: 350,
    range: 380,
    critChance: 0.05,
    critMult: 2,
    burstCooldown: 6000,
    burstRadius: 130,
    burstDamage: 8,
    doubleShotChance: 0,
    staticFieldDps: 0
  };
}

export type ItemKind = 'pasivo' | 'activo';

export interface ItemDef {
  id: string;
  name: string;
  desc: string;
  color: number;
  kind: ItemKind;
  /** Modifica las estadísticas al recogerlo (objetos pasivos acumulables). */
  apply: (s: PlayerStats) => void;
}

// --- Catálogo de ítems --------------------------------------------------------
// PUBLICACIÓN: estos nombres están inspirados en el universo Pokémon. Para
// publicar, renombra "name"/"desc" a términos genéricos (ej: "Batería" -> "Célula de poder").
export const ITEMS: ItemDef[] = [
  {
    id: 'battery',
    name: 'Batería cargada',
    desc: '+2 daño eléctrico',
    color: 0xffd23f,
    kind: 'pasivo',
    apply: (s) => { s.damage += 2; }
  },
  {
    id: 'shoes',
    name: 'Zapatillas rápidas',
    desc: '+35 velocidad',
    color: 0x4fd1ff,
    kind: 'pasivo',
    apply: (s) => { s.speed += 35; }
  },
  {
    id: 'statictail',
    name: 'Cola estática',
    desc: '+8% prob. crítico',
    color: 0xff7ad9,
    kind: 'pasivo',
    apply: (s) => { s.critChance = Math.min(1, s.critChance + 0.08); }
  },
  {
    id: 'thundercore',
    name: 'Núcleo trueno',
    desc: '-1.2s recarga de Thunder Burst',
    color: 0xffe066,
    kind: 'activo',
    apply: (s) => { s.burstCooldown = Math.max(1500, s.burstCooldown - 1200); }
  },
  {
    id: 'magnet',
    name: 'Imán eléctrico',
    desc: '+90 alcance',
    color: 0xb088ff,
    kind: 'pasivo',
    apply: (s) => { s.range += 90; }
  },
  {
    id: 'extraheart',
    name: 'Corazón extra',
    desc: '+2 vida máx. (y cura 2)',
    color: 0xff5470,
    kind: 'pasivo',
    apply: (s) => { s.maxHp += 2; s.hp = Math.min(s.maxHp, s.hp + 2); }
  },
  {
    id: 'doublespark',
    name: 'Chispa doble',
    desc: '+25% de disparar dos rayos',
    color: 0xfff05a,
    kind: 'pasivo',
    apply: (s) => { s.doubleShotChance = Math.min(1, s.doubleShotChance + 0.25); }
  },
  {
    id: 'staticfield',
    name: 'Campo estático',
    desc: 'Daño pasivo a enemigos cercanos',
    color: 0x77e0ff,
    kind: 'pasivo',
    apply: (s) => { s.staticFieldDps += 4; }
  },
  {
    id: 'purenergy',
    name: 'Energía pura',
    desc: 'Cura 4 de vida',
    color: 0x9dff70,
    kind: 'activo',
    apply: (s) => { s.hp = Math.min(s.maxHp, s.hp + 4); }
  },
  {
    id: 'rapidcoil',
    name: 'Bobina rápida',
    desc: '-60ms entre disparos',
    color: 0x66ffd1,
    kind: 'pasivo',
    apply: (s) => { s.fireRate = Math.max(90, s.fireRate - 60); }
  }
];
