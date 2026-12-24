import { readdirSync, readFileSync } from 'node:fs'

export interface PalabraFuente {
  palabra: string
  pista: string
  extracto: string
  wiki?: string
  rae?: string
}

export interface Contenido {
  id: string
  tema: string
  nivel: string
  lado: number
  minimo: number
  maximo: number
  palabras: PalabraFuente[]
}

const carpeta = new URL('../contenido/', import.meta.url)

export function leerContenidos(): Contenido[] {
  return readdirSync(carpeta)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(new URL(f, carpeta), 'utf8')) as Contenido)
}

export function fuenteDe(p: PalabraFuente): { nombre: string; url: string } {
  if (p.wiki) {
    return {
      nombre: 'Wikipedia',
      url: `https://es.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replaceAll(' ', '_'))}`,
    }
  }
  if (p.rae) return { nombre: 'el Diccionario de la RAE', url: `https://dle.rae.es/${encodeURIComponent(p.rae)}` }
  throw new Error(`«${p.palabra}» no tiene fuente (wiki o rae)`)
}
