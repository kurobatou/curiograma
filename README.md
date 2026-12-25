# Curiograma

Crucigramas para aprender mientras uno se distrae. Al descubrir una palabra aparece una `[i]` con información sobre ella.

Se juega en https://kurobatou.github.io/curiograma/. Cada `push` a `main` lo prueba y lo publica (`.github/workflows/publicar.yml`).

Se puede instalar en el teléfono y jugar sin conexión: `src/sin-conexion.js` guarda una copia del sitio en el navegador. Para probarlo: `npm run build` y `npm run preview`.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre el juego en modo desarrollo |
| `npm run build` | Genera el sitio estático en `dist/` |
| `npm test` | Valida las cuadrículas y la lógica del juego |
| `npm run verificar` | Comprueba que los artículos de Wikipedia existan |

## Cómo se arman

Hay tres niveles: fácil, intermedio y difícil. Cada partida nueva arma en el navegador un crucigrama distinto que mezcla varios temas de forma pareja. Prefiere los temas que menos han salido y evita las palabras de las últimas partidas.

`contenido/<tema>-<nivel>.json` es el banco de palabras. Cada una lleva `palabra`, `pista`, `extracto` y su fuente: `wiki` (título del artículo) y, si conviene, también `rae` (entrada del diccionario). El tamaño de cada nivel y cuántos temas usa están en `src/armar.ts`.

Para añadir palabras o temas: editar o crear archivos del banco y ejecutar `npm run verificar` y `npm test`.
