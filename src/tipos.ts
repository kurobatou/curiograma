export type Direccion = 'H' | 'V'

export interface Entrada {
  id: string
  numero: number
  direccion: Direccion
  fila: number
  col: number
  /** Letras que van en la cuadrícula: mayúsculas, sin tildes, con Ñ. */
  respuesta: string
  /** Forma escrita normal, con tildes. */
  palabra: string
  pista: string
  extracto: string
  fuente: { nombre: string; url: string }
}

export interface Crucigrama {
  id: string
  tema: string
  nivel: string
  filas: number
  columnas: number
  entradas: Entrada[]
}
