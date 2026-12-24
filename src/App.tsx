import { useEffect, useState } from 'react'
import dificil from './crucigramas/geografia-dificil.json'
import facil from './crucigramas/geografia-facil.json'
import medio from './crucigramas/geografia-medio.json'
import { Inicio } from './Inicio.tsx'
import { Juego } from './Juego.tsx'
import type { Crucigrama } from './tipos.ts'

const crucigramas = [facil, medio, dificil] as Crucigrama[]
const idDeLaUrl = () => location.hash.replace(/^#\/?/, '')

export function App() {
  const [id, setId] = useState(idDeLaUrl)

  useEffect(() => {
    const alCambiar = () => {
      setId(idDeLaUrl())
      scrollTo(0, 0)
    }
    addEventListener('hashchange', alCambiar)
    return () => removeEventListener('hashchange', alCambiar)
  }, [])

  const actual = crucigramas.find((c) => c.id === id)
  useEffect(() => {
    document.title = actual ? `${actual.tema}, ${actual.nivel.toLowerCase()} · Crucigrama` : 'Crucigrama'
  }, [actual])

  return actual ? <Juego key={actual.id} crucigrama={actual} /> : <Inicio crucigramas={crucigramas} />
}
