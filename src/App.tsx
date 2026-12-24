import { useEffect, useReducer, useState } from 'react'
import { NIVELES } from './armar.ts'
import { juegoDe, juegoNuevo } from './guardado.ts'
import { Inicio } from './Inicio.tsx'
import { Juego } from './Juego.tsx'

const idDeLaUrl = () => location.hash.replace(/^#\/?/, '')

export function App() {
  const [id, setId] = useState(idDeLaUrl)
  const [, refrescar] = useReducer((n: number) => n + 1, 0)

  useEffect(() => {
    const alCambiar = () => {
      setId(idDeLaUrl())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', alCambiar)
    return () => removeEventListener('hashchange', alCambiar)
  }, [])

  const actual = NIVELES.find((n) => n.id === id)
  useEffect(() => {
    document.title = actual ? `${actual.nivel} · Crucigrama` : 'Crucigrama'
  }, [actual])

  const empezarOtro = (nivel: string) => {
    juegoNuevo(nivel)
    location.hash = `#/${nivel}`
    refrescar()
  }

  if (!actual) return <Inicio juegos={NIVELES.map((n) => juegoDe(n.id))} alEmpezarOtro={empezarOtro} />
  const juego = juegoDe(actual.id)
  return (
    <Juego
      key={`${actual.id}-${juego.crucigrama.semilla}`}
      crucigrama={juego.crucigrama}
      inicial={juego.partida}
      alEmpezarOtro={() => empezarOtro(actual.id)}
    />
  )
}
