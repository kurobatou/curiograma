import type { Juego } from './guardado.ts'
import { clavesDe, crearTablero, formatoTiempo, tiempoTotal } from './partida.ts'

const DESCRIPCION: Record<string, string> = {
  Fácil: 'Pistas directas, para una pausa corta.',
  Intermedio: 'Pistas menos obvias y palabras más largas.',
  Difícil: 'Pistas indirectas y vocabulario especializado.',
}

function Tarjeta({ juego, alEmpezarOtro }: { juego: Juego; alEmpezarOtro: () => void }) {
  const { crucigrama: c, partida } = juego
  const claves = [...crearTablero(c).keys()]
  const ganadas = new Set(
    c.entradas.filter((e) => partida.descubiertas.includes(e.id)).flatMap((e) => clavesDe(e)),
  )
  const empezada = partida.segundos > 0 || Object.keys(partida.letras).length > 0

  return (
    <div className="tarjeta">
      <a href={`#/${c.id}`}>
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
            {partida.terminada
              ? `Completado en ${formatoTiempo(tiempoTotal(partida))}`
              : empezada
                ? `Continuar: ${partida.descubiertas.length} de ${c.entradas.length} descubiertas`
                : 'Empezar'}
          </span>
        </span>
      </a>
      {partida.terminada && (
        <button type="button" onClick={alEmpezarOtro}>
          Nueva partida
        </button>
      )}
    </div>
  )
}

interface Props {
  juegos: Juego[]
  alEmpezarOtro: (nivel: string) => void
}

export function Inicio({ juegos, alEmpezarOtro }: Props) {
  return (
    <main className="inicio">
      <h1>Crucigrama</h1>
      <p className="entrada-texto">
        Geografía, historia, química, física y personalidades, todo mezclado y distinto en cada partida. Cada palabra
        que descubres te cuenta algo: resuélvela y pulsa la <span className="ejemplo-i">i</span> que aparece junto a la
        pista.
      </p>
      <div className="tarjetas">
        {juegos.map((j) => (
          <Tarjeta key={j.crucigrama.id} juego={j} alEmpezarOtro={() => alEmpezarOtro(j.crucigrama.id)} />
        ))}
      </div>
    </main>
  )
}
