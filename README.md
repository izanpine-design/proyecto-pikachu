# Pika Roguelike (prototipo)

Roguelike top-down 2D por habitaciones, inspirado en *The Binding of Isaac*, hecho con **Phaser 3 + Vite + TypeScript**. Controlas a "Pikachu" (placeholder), atraviesas **3 niveles** cada vez más difíciles, limpias salas de enemigos, recoges mejoras y derrotas al jefe de cada nivel.

> ⚠️ **Propiedad intelectual:** es un *fan-game* / prototipo personal. **No usa ningún asset oficial de Pokémon**: todos los gráficos se generan por código (círculos, cuadrados, el "Pikachu" dibujado a mano en `BootScene`). Los nombres (Pikachu, Rattata, etc.) son solo placeholders. Para publicar, lee la sección *Cómo despublicar la marca* más abajo.

## Requisitos

- **Node.js 18+** (probado con Node 24). Descárgalo de https://nodejs.org si no lo tienes.

## Ejecutar

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite (por defecto http://localhost:5173).

Otros comandos:

```bash
npm run build     # comprueba tipos (tsc) y genera build de producción en dist/
npm run preview   # sirve el build de producción
```

## Controles

| Acción | Tecla |
|--------|-------|
| Moverse (8 direcciones) | **W A S D** |
| Apuntar | **ratón** |
| Disparar rayo | **click izquierdo** |
| Thunder Burst (AoE) | **ESPACIO** |

Las **puertas se abren** (verde) solo al limpiar la sala de enemigos. La **sala del jefe** saca un **portal** al vencerlo: entra para avanzar de nivel (o ganar, en el nivel 3).

## Cómo está organizado

```
src/
  main.ts                 # Arranque de Phaser y registro de escenas
  scenes/
    BootScene.ts          # Genera TODAS las texturas por código (sin assets)
    MenuScene.ts          # Pantalla de inicio
    GameScene.ts          # Cerebro de la run: salas, combate, ítems, jefes
    GameOverScene.ts      # Muerte permanente + reinicio
    VictoryScene.ts       # Victoria + resumen de objetos
  entities/
    Creature.ts           # Base con vida/knockback/flash (enemigos y jefes)
    Player.ts             # Pikachu: input, disparo, burst, daño, i-frames
    Enemy.ts              # IA dirigida por 'behavior' (chase/erratic/shooter/...)
    Boss.ts               # Jefe con fases y patrones (aimed/spread/nova/charge)
    Projectile.ts         # Proyectil reutilizable (pooled) jugador/enemigo
  systems/
    RoomSystem.ts         # Generación procedural del grafo de salas
    ItemSystem.ts         # Selección de ítems
    LevelSystem.ts        # Escalado de dificultad por nivel
  data/                   # DATOS PUROS — amplía el juego aquí sin tocar lógica
    enemies.ts            #   catálogo de enemigos
    items.ts              #   estadísticas del jugador + catálogo de ítems
    levels.ts             #   3 niveles + definición de cada jefe
  ui/
    HUD.ts                # Vida, stats, energía, objetos, nivel/sala, jefe
  utils/
    rng.ts                # RNG semillado (mismas seeds = mismas runs)
    constants.ts          # Medidas, capas, direcciones
```

**Idea clave:** las salas **no** son escenas separadas. `RoomSystem` genera un grafo de salas (datos) y `GameScene` las "monta/desmonta" reutilizando los mismos grupos de físicas. Las estadísticas y el inventario se pasan entre niveles vía *scene data* → persistencia roguelike dentro de la run; al morir se pierde todo (muerte permanente).

## Cómo ampliarlo (ejemplos rápidos)

- **Nuevo ítem:** añade un objeto a `ITEMS` en `src/data/items.ts` con su `apply(stats)`. Aparecerá solo en las salas de recompensa.
- **Nuevo enemigo:** añade una entrada a `ENEMIES` en `src/data/enemies.ts` (elige un `behavior` existente) y mételo en el `enemyPool` de algún nivel en `src/data/levels.ts`. La textura se genera automáticamente.
- **Nuevo comportamiento de IA:** añade un `case` en `Enemy.preUpdate` (`src/entities/Enemy.ts`).
- **Ajustar dificultad:** cambia `difficulty`, `enemiesPerRoom`, `normalRooms` o las stats del `boss` en `src/data/levels.ts`. Las stats base del jugador están en `createBaseStats()` (`src/data/items.ts`).
- **Ver cuerpos de colisión:** pon `debug: true` en `arcade` dentro de `src/main.ts`.

### Pendientes / ideas para seguir (arquitectura ya preparada)

- Tienda (ya existe `ItemSystem.randomChoices` para una pantalla de elección).
- Cofres y objetos activos con tecla dedicada.
- Minimapa a partir del grafo de `RoomSystem`.
- Seeds compartibles (el RNG ya es determinista).

## Cómo "despublicar" la marca (para lanzar de verdad)

1. **Sprites propios:** en `BootScene.ts`, sustituye las texturas generadas por `this.load.image('tex_player', '...')` con tus PNG.
2. **Nombres:** cambia `name` en `data/enemies.ts`, `data/items.ts` y `data/levels.ts`, y los textos de las escenas (`MenuScene`, `VictoryScene`). Toda la lógica usa `key`/`id` internos, así que renombrar los textos no rompe nada.
3. Revisa que ningún color/nombre evoque marcas registradas.
```
