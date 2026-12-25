export type Direccion = 'H' | 'V'

export interface Fuente {
  nombre: string
  url: string
}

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
  /** Encabezado de la ventana de información: «Isaac Newton» para «Newton». */
  titulo: string
  tema: string
  pista: string
  extracto: string
  fuente: Fuente
  otraFuente?: Fuente
  /** Texto para buscar más en Google. */
  busqueda: string
}

export interface Crucigrama {
  /** Nivel: facil, intermedio o dificil. */
  id: string
  semilla: number
  nivel: string
  filas: number
  columnas: number
  entradas: Entrada[]
}
