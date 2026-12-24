import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import {
  clave, clavesDe, crearReductor, crearTablero, cursorEn, formatoTiempo, palabrasConError, partidaNueva,
  tiempoTotal, type Accion, type Estado,
} from '../src/partida.ts'
import { normalizar } from '../src/texto.ts'
import type { Crucigrama } from '../src/tipos.ts'

const carpeta = new URL('../src/crucigramas/', import.meta.url)
const crucigramas = readdirSync(carpeta).map(
  (f) => JSON.parse(readFileSync(new URL(f, carpeta), 'utf8')) as Crucigrama,
)

/** Lee la cuadrícula a ciegas y devuelve toda secuencia de 2 o más letras seguidas. */
function secuencias(c: Crucigrama): string[] {
  const t = crearTablero(c)
  const halladas: string[] = []
  for (const [a, b, d] of [[c.filas, c.columnas, 'H'], [c.columnas, c.filas, 'V']] as const)
    for (let i = 0; i < a; i++) {
      let texto = ''
      for (let j = 0; j <= b; j++) {
        const letra = t.get(d === 'H' ? clave(i, j) : clave(j, i))?.letra
        if (letra) texto += letra
        else {
          if (texto.length > 1) halladas.push(d + texto)
          texto = ''
        }
      }
    }
  return halladas.sort()
}

for (const c of crucigramas) {
  test(`${c.id}: cuadrícula válida`, () => {
    // Las letras de los cruces coinciden y no se forman palabras accidentales.
    const letras = new Map<string, string>()
    for (const e of c.entradas)
      clavesDe(e).forEach((k, i) => {
        assert.equal(letras.get(k) ?? e.respuesta[i], e.respuesta[i], `cruce en ${k}`)
        letras.set(k, e.respuesta[i]!)
      })
    assert.deepEqual(secuencias(c), c.entradas.map((e) => e.direccion + e.respuesta).sort())
    assert.equal(new Set(c.entradas.map((e) => e.respuesta)).size, c.entradas.length)
    for (const e of c.entradas) {
      assert.equal(normalizar(e.palabra), e.respuesta)
      assert.ok(e.pista && e.extracto && e.fuente.url.startsWith('https://'))
      assert.ok(!normalizar(e.pista).includes(e.respuesta), `la pista delata ${e.palabra}`)
    }
  })

  test(`${c.id}: todas las palabras están conectadas`, () => {
    const vistas = new Set([c.entradas[0]!.id])
    for (let antes = 0; antes !== vistas.size; ) {
      antes = vistas.size
      const claves = new Set(c.entradas.filter((e) => vistas.has(e.id)).flatMap(clavesDe))
      for (const e of c.entradas) if (clavesDe(e).some((k) => claves.has(k))) vistas.add(e.id)
    }
    assert.equal(vistas.size, c.entradas.length)
  })

  test(`${c.id}: se puede resolver tecleando`, () => {
    const { jugar, escribir } = mesa(c)
    for (const e of c.entradas) escribir(e.id)
    const { partida } = jugar()
    assert.equal(partida.terminada, true)
    assert.equal(partida.ayudas, 0)
  })
}

function mesa(c: Crucigrama) {
  const reductor = crearReductor(c, crearTablero(c))
  let estado: Estado = { partida: partidaNueva(), cursor: cursorEn(c.entradas[0]!) }
  const jugar = (...acciones: Accion[]) => (estado = acciones.reduce(reductor, estado))
  const ver = (id: string) => c.entradas.find((e) => e.id === id)!
  const escribir = (id: string, texto = ver(id).palabra) => {
    const e = ver(id)
    estado = { ...estado, cursor: cursorEn(e) }
    return jugar(...[...texto].map((letra) => ({ tipo: 'letra', letra }) as const))
  }
  return { jugar, escribir }
}

const facil = crucigramas.find((c) => c.id === 'geografia-facil')!
const primera = facil.entradas[0]!

test('normalizar quita tildes y conserva la ñ', () => {
  assert.equal(normalizar('Panamá'), 'PANAMA')
  assert.equal(normalizar('Cañón'), 'CAÑON')
  assert.equal(normalizar('ñ'), 'Ñ')
  assert.equal(normalizar('n\u0303ü'), 'ÑU')
})

test('una palabra mal escrita se marca y se puede corregir; una correcta queda fija', () => {
  const { jugar, escribir } = mesa(facil)
  const mala = 'X'.repeat(primera.respuesta.length)
  let { partida } = escribir(primera.id, mala)
  assert.ok(palabrasConError(facil, partida).has(primera.id))
  assert.deepEqual(partida.descubiertas, [])
  partida = jugar({ tipo: 'borrar' }).partida
  assert.equal(palabrasConError(facil, partida).size, 0)
  partida = escribir(primera.id).partida
  assert.deepEqual(partida.descubiertas, [primera.id])
  assert.equal(jugar({ tipo: 'borrar' }).partida, partida)
  assert.equal(escribir(primera.id, mala).partida, partida)
})

test('las ayudas suman tiempo y no se cobran dos veces', () => {
  const { jugar } = mesa(facil)
  jugar({ tipo: 'segundo' }, { tipo: 'revelarLetra' })
  const { partida } = jugar({ tipo: 'revelarPalabra' }, { tipo: 'revelarPalabra' })
  assert.deepEqual(partida.descubiertas, [primera.id])
  assert.equal(partida.ayudas, 2)
  assert.equal(tiempoTotal(partida), 76)
  assert.equal(formatoTiempo(76), '01:16')
  assert.equal(formatoTiempo(3661), '1:01:01')
})
