import { cargar } from './guardado.ts'
import { clavesDe, crearTablero, formatoTiempo, tiempoTotal } from './partida.ts'
import type { Crucigrama } from './tipos.ts'

const DESCRIPCION: Record<string, string> = {
  Fácil: 'Pistas directas, para una pausa corta.',
  Medio: 'Pistas menos obvias y palabras más largas.',
  Difícil: 'Pistas indirectas y vocabulario de geógrafo.',
}

function Tarjeta({ c }: { c: Crucigrama }) {
  const partida = cargar(c)
  const claves = [...crearTablero(c).keys()]
  const ganadas = new Set(
    c.entradas.filter((e) => partida?.descubiertas.includes(e.id)).flatMap((e) => clavesDe(e)),
  )
  const empezada = partida && (partida.segundos > 0 || Object.keys(partida.letras).length > 0)

  return (
    <a className="tarjeta" href={`#/${c.id}`}>
      <svg className="miniatura" viewBox={`-1 -1 ${c.columnas + 2} ${c.filas + 2}`} aria-hidden="true">
        {claves.map((k) => {
          const [f, col] = k.split(',').map(Number)
          return (
            <rect key={k} x={col! + 0.05} y={f! + 0.05} width="0.9" height="0.9" className={ganadas.has(k) ? 'ganada' : ''} />
          )
        })}
      </svg>
      <span className="tarjeta-texto">
        <strong>{c.nivel}</strong>
        <span>{DESCRIPCION[c.nivel]}</span>
        <span className="tarjeta-datos">
          {c.entradas.length} palabras, {c.filas}×{c.columnas}
        </span>
        <span className="tarjeta-estado">
          {partida?.terminada
            ? `Completado en ${formatoTiempo(tiempoTotal(partida))}`
            : empezada
              ? `Continuar: ${partida.descubiertas.length} de ${c.entradas.length} descubiertas`
              : 'Empezar'}
        </span>
      </span>
    </a>
  )
}

export function Inicio({ crucigramas }: { crucigramas: Crucigrama[] }) {
  return (
    <main className="inicio">
      <h1>Crucigrama</h1>
      <p className="entrada-texto">
        Cada palabra que descubres te cuenta algo. Resuélvela y pulsa la <span className="ejemplo-i">i</span> que
        aparece junto a la pista.
      </p>
      <h2>Geografía</h2>
      <div className="tarjetas">
        {crucigramas.map((c) => (
          <Tarjeta key={c.id} c={c} />
        ))}
      </div>
    </main>
  )
}
