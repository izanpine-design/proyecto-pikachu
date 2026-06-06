// ===========================================================================
// ItemSystem: selección de ítems de recompensa con el RNG semillado.
// Centraliza la lógica para que sea fácil añadir rareza, pools por nivel, etc.
// ===========================================================================

import { RNG } from '../utils/rng';
import { ITEMS, type ItemDef } from '../data/items';

export class ItemSystem {
  static byId(id: string): ItemDef | undefined {
    return ITEMS.find((i) => i.id === id);
  }

  /** Un ítem aleatorio cualquiera. */
  static random(rng: RNG): ItemDef {
    return rng.pick(ITEMS);
  }

  /** N ítems distintos (para una futura pantalla de elección/tienda). */
  static randomChoices(rng: RNG, n: number): ItemDef[] {
    return rng.shuffle(ITEMS).slice(0, Math.min(n, ITEMS.length));
  }
}
