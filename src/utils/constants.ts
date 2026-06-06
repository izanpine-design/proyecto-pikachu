// ===========================================================================
// Constantes globales del juego.
// Tener TODO esto centralizado hace que afinar el "game feel" sea trivial.
// ===========================================================================

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 640;

// Grosor del muro perimetral de cada sala.
export const WALL = 32;

// Área interior jugable de una sala (lo que queda dentro de los muros).
export const ROOM_LEFT = WALL;
export const ROOM_TOP = WALL;
export const ROOM_RIGHT = GAME_WIDTH - WALL;
export const ROOM_BOTTOM = GAME_HEIGHT - WALL;
export const ROOM_CENTER_X = GAME_WIDTH / 2;
export const ROOM_CENTER_Y = GAME_HEIGHT / 2;

// Ancho del hueco de las puertas.
export const DOOR_SIZE = 110;

// Claves de texturas generadas en BootScene. Usar constantes evita typos.
export const TEX = {
  player: 'tex_player',
  bulletPlayer: 'tex_bullet_player',
  bulletEnemy: 'tex_bullet_enemy',
  wall: 'tex_wall',
  door: 'tex_door',
  portal: 'tex_portal',
  item: 'tex_item',
  obstacle: 'tex_obstacle',
  hazard: 'tex_hazard',
  particle: 'tex_particle'
} as const;

// Profundidades de render (orden de capas).
export const DEPTH = {
  floor: 0,
  hazard: 1,
  obstacle: 5,
  door: 6,
  item: 7,
  bullet: 10,
  enemy: 12,
  player: 15,
  fx: 20,
  hud: 100
} as const;

// Direcciones cardinales para puertas/salas.
export type Dir = 'N' | 'E' | 'S' | 'W';
export const DIRS: Dir[] = ['N', 'E', 'S', 'W'];

export const OPPOSITE: Record<Dir, Dir> = {
  N: 'S',
  S: 'N',
  E: 'W',
  W: 'E'
};

// Delta de coordenadas de cuadrícula por dirección.
export const DIR_DELTA: Record<Dir, { x: number; y: number }> = {
  N: { x: 0, y: -1 },
  S: { x: 0, y: 1 },
  E: { x: 1, y: 0 },
  W: { x: -1, y: 0 }
};
