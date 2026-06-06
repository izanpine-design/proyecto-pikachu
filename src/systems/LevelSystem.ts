// ===========================================================================
// LevelSystem: helpers de nivel y escalado de dificultad.
// Pequeño, pero centraliza el "cómo se hace más difícil cada nivel".
// ===========================================================================

import { LEVELS, TOTAL_LEVELS, type LevelDef } from '../data/levels';
import { ENEMIES, type EnemyDef } from '../data/enemies';

export class LevelSystem {
  static get(index: number): LevelDef {
    return LEVELS[Math.max(0, Math.min(index, TOTAL_LEVELS - 1))];
  }

  static isLast(index: number): boolean {
    return index >= TOTAL_LEVELS - 1;
  }

  /**
   * Devuelve una copia de la definición del enemigo con vida/daño escalados
   * por la dificultad del nivel. No muta el catálogo base.
   */
  static scaledEnemy(key: string, level: LevelDef): EnemyDef {
    const base = ENEMIES[key];
    const d = level.difficulty;
    return {
      ...base,
      hp: Math.round(base.hp * d),
      touchDamage: base.touchDamage, // el contacto se mantiene legible
      projectileDamage: base.projectileDamage,
      speed: Math.round(base.speed * (1 + (d - 1) * 0.25))
    };
  }
}
