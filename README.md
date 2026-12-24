# Crucigramas

Crucigramas para aprender mientras uno se distrae. Al descubrir una palabra aparece una `[i]` con información sobre ella.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre el juego en modo desarrollo |
| `npm run build` | Genera el sitio estático en `dist/` |
| `npm test` | Valida las cuadrículas y la lógica del juego |
| `npm run generar` | Crea las cuadrículas a partir de `contenido/`. Con `-- 7` usa otra semilla y salen distintas |
| `npm run verificar` | Comprueba que los artículos de Wikipedia existan |

## Añadir un crucigrama

1. Crear `contenido/<id>.json` con más palabras candidatas de las necesarias. Cada una lleva `palabra`, `pista`, `extracto` y una fuente: `wiki` (título del artículo) o `rae` (entrada del diccionario).
2. Ejecutar `npm run verificar`, `npm run generar` y `npm test`.
3. Importarlo en `src/App.tsx`.

Regenerar una cuadrícula con otra forma descarta las partidas guardadas de ese crucigrama.
