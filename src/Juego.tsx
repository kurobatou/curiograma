import { useEffect, useMemo, useReducer, useRef, useState, type CSSProperties } from 'react'
import { guardar } from './guardado.ts'
import {
  PENALIZACION,
  casillasFijas,
  clave,
  clavesDe,
  crearReductor,
  crearTablero,
  cursorEn,
  entradaActiva,
  formatoTiempo,
  palabrasConError,
  tiempoTotal,
  type Partida,
} from './partida.ts'
import type { Crucigrama, Direccion, Entrada } from './tipos.ts'
import { Ventana } from './Ventana.tsx'

type Abierta = { tipo: 'info'; entrada: Entrada } | { tipo: 'resumen' } | { tipo: 'otra' } | null

const TECLAS = ['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM']
const FLECHAS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}
const NOMBRE: Record<Direccion, string> = { H: 'Horizontales', V: 'Verticales' }

function MasInfo({ entrada }: { entrada: Entrada }) {
  const busqueda = `https://www.google.com/search?q=${encodeURIComponent(entrada.busqueda)}`
  return (
    <>
      <p className="tema">{entrada.tema}</p>
      <p>{entrada.extracto}</p>
      <p className="enlaces">
        {[entrada.fuente, entrada.otraFuente].map(
          (f) =>
            f && (
              <a key={f.url} href={f.url} target="_blank" rel="noopener noreferrer">
                Más en {f.nombre}
              </a>
            ),
        )}
        <a href={busqueda} target="_blank" rel="noopener noreferrer">
          Buscar en Google
        </a>
      </p>
    </>
  )
}

interface Props {
  crucigrama: Crucigrama
  inicial: Partida
  alEmpezarOtro: () => void
}

export function Juego({ crucigrama, inicial, alEmpezarOtro }: Props) {
  const tablero = useMemo(() => crearTablero(crucigrama), [crucigrama])
  const reductor = useMemo(() => crearReductor(crucigrama, tablero), [crucigrama, tablero])
  const [{ partida, cursor }, enviar] = useReducer(reductor, null, () => ({
    partida: inicial,
    cursor: cursorEn(crucigrama.entradas[0]!),
  }))

  const [abierta, setAbierta] = useState<Abierta>(null)
  const [pausado, setPausado] = useState(false)
  const [visible, setVisible] = useState(!document.hidden)
  const [verTiempo, setVerTiempo] = useState(true)
  const [teclado, setTeclado] = useState(() => matchMedia('(pointer: coarse), (max-width: 760px)').matches)

  const activa = entradaActiva(tablero, cursor)
  const kCursor = clave(cursor.fila, cursor.col)
  const enPalabra = new Set(clavesDe(activa))
  const fijas = casillasFijas(crucigrama, partida)
  const conError = palabrasConError(crucigrama, partida)
  const descubierta = (e: Entrada) => partida.descubiertas.includes(e.id)

  useEffect(() => guardar(crucigrama, partida), [crucigrama, partida])

  // Reloj: se detiene en pausa, con la pestaña oculta, al leer una ventana y al terminar.
  const corre = !pausado && visible && !abierta && !partida.terminada
  useEffect(() => {
    if (!corre) return
    const t = setInterval(() => enviar({ tipo: 'segundo' }), 1000)
    return () => clearInterval(t)
  }, [corre])
  useEffect(() => {
    const alCambiar = () => setVisible(!document.hidden)
    document.addEventListener('visibilitychange', alCambiar)
    return () => document.removeEventListener('visibilitychange', alCambiar)
  }, [])

  // Al colocar la última palabra se abre el resumen (no al volver a una partida ya terminada).
  const estabaTerminada = useRef(partida.terminada)
  useEffect(() => {
    if (partida.terminada && !estabaTerminada.current) setAbierta({ tipo: 'resumen' })
    estabaTerminada.current = partida.terminada
  }, [partida.terminada])

  const bloqueado = pausado || abierta !== null
  useEffect(() => {
    if (bloqueado) return
    const alPulsar = (ev: KeyboardEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.isComposing) return
      const flecha = FLECHAS[ev.key]
      if (flecha) enviar({ tipo: 'mover', df: flecha[0], dc: flecha[1] })
      else if (ev.key === 'Backspace') enviar({ tipo: 'borrar' })
      else if (/^\p{L}$/u.test(ev.key)) enviar({ tipo: 'letra', letra: ev.key })
      else return
      ev.preventDefault()
    }
    addEventListener('keydown', alPulsar)
    return () => removeEventListener('keydown', alPulsar)
  }, [bloqueado])

  // Si el foco está en el tablero, acompaña al cursor (lectores de pantalla y tabulador).
  const refTablero = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (refTablero.current?.contains(document.activeElement))
      refTablero.current.querySelector<HTMLElement>('.cursor')?.focus({ preventScroll: true })
  }, [kCursor])

  // Mantener la pista activa a la vista dentro de su lista, sin mover la página.
  const refPista = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const li = refPista.current
    const lista = li?.parentElement
    if (!li || !lista || lista.scrollHeight <= lista.clientHeight) return
    const arriba = li.offsetTop - lista.offsetTop
    if (arriba < lista.scrollTop) lista.scrollTop = arriba
    else if (arriba + li.offsetHeight > lista.scrollTop + lista.clientHeight)
      lista.scrollTop = arriba + li.offsetHeight - lista.clientHeight
  }, [activa.id])

  const saltar = (paso: 1 | -1) => {
    const orden = (['H', 'V'] as const).flatMap((d) => crucigrama.entradas.filter((e) => e.direccion === d))
    const i = orden.findIndex((e) => e.id === activa.id)
    enviar({ tipo: 'entrada', entrada: orden[(i + paso + orden.length) % orden.length]! })
  }

  const botonInfo = (e: Entrada) =>
    descubierta(e) && (
      <button
        type="button"
        className="info"
        aria-label={`Información sobre ${e.palabra}`}
        onClick={() => setAbierta({ tipo: 'info', entrada: e })}
      >
        i
      </button>
    )

  const casillas = []
  for (let f = 0; f < crucigrama.filas; f++) {
    for (let c = 0; c < crucigrama.columnas; c++) {
      const k = clave(f, c)
      const casilla = tablero.get(k)
      if (!casilla) continue
      const ganada = [casilla.H, casilla.V].some((e) => e && descubierta(e))
      const error = !fijas.has(k) && [casilla.H, casilla.V].some((e) => e && conError.has(e.id))
      const clases = ['casilla']
      if (ganada) clases.push('ganada')
      if (error) clases.push('error')
      if (partida.reveladas.includes(k)) clases.push('revelada')
      if (enPalabra.has(k)) clases.push('en-palabra')
      if (k === kCursor) clases.push('cursor')
      casillas.push(
        <button
          key={k}
          type="button"
          className={clases.join(' ')}
          style={{ gridRow: f + 1, gridColumn: c + 1 }}
          tabIndex={k === kCursor ? 0 : -1}
          aria-current={k === kCursor || undefined}
          aria-label={`Fila ${f + 1}, columna ${c + 1}: ${partida.letras[k] ?? 'vacía'}${error ? ', palabra con errores' : ''}`}
          onClick={() => enviar({ tipo: 'casilla', fila: f, col: c })}
        >
          {casilla.numero && <span className="numero">{casilla.numero}</span>}
          {partida.letras[k]}
        </button>,
      )
    }
  }

  return (
    <div className={teclado && !partida.terminada ? 'juego con-teclado' : 'juego'}>
      <header className="barra">
        <a href="#/" className="volver">
          ← Crucigramas
        </a>
        <h1>
          Crucigrama <span>{crucigrama.nivel}</span>
        </h1>
        <div className="reloj">
          <button
            type="button"
            className="tiempo"
            onClick={() => setVerTiempo(!verTiempo)}
            aria-label={verTiempo ? `Tiempo ${formatoTiempo(tiempoTotal(partida))}. Ocultar` : 'Mostrar tiempo'}
            title={verTiempo ? 'Ocultar tiempo' : 'Mostrar tiempo'}
          >
            {verTiempo ? formatoTiempo(tiempoTotal(partida)) : 'Ver tiempo'}
          </button>
          {!partida.terminada && (
            <button type="button" onClick={() => setPausado(!pausado)}>
              {pausado ? 'Seguir' : 'Pausa'}
            </button>
          )}
        </div>
      </header>

      <main className="mesa">
        <section className="zona-tablero" aria-label="Tablero">
          <div className="pista-activa" aria-live="polite">
            <button type="button" onClick={() => saltar(-1)} aria-label="Pista anterior" disabled={pausado}>
              ‹
            </button>
            <p>
              {pausado ? (
                'En pausa'
              ) : (
                <>
                  <b>
                    {activa.numero} {activa.direccion === 'H' ? 'horizontal' : 'vertical'}
                  </b>{' '}
                  {activa.pista} ({activa.respuesta.length}) {botonInfo(activa)}
                </>
              )}
            </p>
            <button type="button" onClick={() => saltar(1)} aria-label="Pista siguiente" disabled={pausado}>
              ›
            </button>
          </div>

          <div
            ref={refTablero}
            className="tablero"
            style={{ '--filas': crucigrama.filas, '--columnas': crucigrama.columnas } as CSSProperties}
          >
            {pausado ? (
              <button type="button" className="seguir" onClick={() => setPausado(false)}>
                Seguir jugando
              </button>
            ) : (
              casillas
            )}
          </div>

          <div className="acciones">
            {partida.terminada ? (
              <button type="button" className="principal" onClick={() => setAbierta({ tipo: 'resumen' })}>
                Ver resumen
              </button>
            ) : (
              <>
                <button type="button" disabled={pausado || fijas.has(kCursor)} onClick={() => enviar({ tipo: 'revelarLetra' })}>
                  Revelar letra <small>+{PENALIZACION.letra} s</small>
                </button>
                <button type="button" disabled={pausado || descubierta(activa)} onClick={() => enviar({ tipo: 'revelarPalabra' })}>
                  Revelar palabra <small>+{PENALIZACION.palabra} s</small>
                </button>
                <button type="button" aria-pressed={teclado} onClick={() => setTeclado(!teclado)}>
                  Teclado
                </button>
              </>
            )}
            <button type="button" onClick={() => (partida.terminada ? alEmpezarOtro() : setAbierta({ tipo: 'otra' }))}>
              Nueva partida
            </button>
          </div>
        </section>

        <div className="listas" hidden={pausado}>
          {(['H', 'V'] as const).map((d) => (
            <section key={d}>
              <h2>{NOMBRE[d]}</h2>
              <ol>
                {crucigrama.entradas
                  .filter((e) => e.direccion === d)
                  .map((e) => (
                    <li
                      key={e.id}
                      ref={e.id === activa.id ? refPista : null}
                      className={`${descubierta(e) ? 'lista' : ''} ${e.id === activa.id ? 'activa' : ''}`}
                    >
                      <button
                        type="button"
                        className="pista"
                        aria-current={e.id === activa.id || undefined}
                        onClick={() => enviar({ tipo: 'entrada', entrada: e })}
                      >
                        <b>{e.numero}</b>
                        <span>
                          {e.pista} <small>({e.respuesta.length})</small>
                        </span>
                      </button>
                      {botonInfo(e)}
                    </li>
                  ))}
              </ol>
            </section>
          ))}
        </div>
      </main>

      {teclado && !partida.terminada && !pausado && (
        <div className="teclado" role="group" aria-label="Teclado">
          {TECLAS.map((fila, i) => (
            <div key={fila}>
              {[...fila].map((l) => (
                <button key={l} type="button" onClick={() => enviar({ tipo: 'letra', letra: l })}>
                  {l}
                </button>
              ))}
              {i === 2 && (
                <button type="button" className="borrar" onClick={() => enviar({ tipo: 'borrar' })}>
                  Borrar
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {abierta?.tipo === 'info' && (
        <Ventana titulo={abierta.entrada.titulo} alCerrar={() => setAbierta(null)}>
          <MasInfo entrada={abierta.entrada} />
        </Ventana>
      )}

      {abierta?.tipo === 'otra' && (
        <Ventana titulo="¿Empezar otro crucigrama?" alCerrar={() => setAbierta(null)}>
          <p>Tendrá otras palabras. Este crucigrama y tu avance en él se perderán.</p>
          <div className="acciones">
            <button
              type="button"
              className="principal"
              onClick={alEmpezarOtro}
            >
              Nueva partida
            </button>
            <button type="button" onClick={() => setAbierta(null)}>
              Seguir con esta partida
            </button>
          </div>
        </Ventana>
      )}

      {abierta?.tipo === 'resumen' && (
        <Ventana titulo="Crucigrama completo" alCerrar={() => setAbierta(null)}>
          <p>
            Tiempo: <b>{formatoTiempo(tiempoTotal(partida))}</b>
            {partida.ayudas > 0
              ? `, con ${partida.ayudas} ${partida.ayudas === 1 ? 'ayuda' : 'ayudas'} (+${formatoTiempo(partida.penalizacion)})`
              : ', sin ayudas'}
            . Esto es lo que descubriste:
          </p>
          <div className="aprendido">
            {crucigrama.entradas.map((e) => (
              <details key={e.id}>
                <summary>
                  <b>{e.titulo}</b>: {e.pista}
                </summary>
                <MasInfo entrada={e} />
              </details>
            ))}
          </div>
          <div className="acciones">
            <button type="button" className="principal" onClick={alEmpezarOtro}>
              Nueva partida
            </button>
            <a className="boton" href="#/">
              Elegir nivel
            </a>
          </div>
        </Ventana>
      )}
    </div>
  )
}
