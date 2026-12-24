import { readdirSync, readFileSync } from 'node:fs'
import type { Contenido } from '../src/armar.ts'

const carpeta = new URL('../contenido/', import.meta.url)

export function leerContenidos(): Contenido[] {
  return readdirSync(carpeta)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => JSON.parse(readFileSync(new URL(f, carpeta), 'utf8')) as Contenido)
}
