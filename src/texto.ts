/** Mayúsculas sin tildes ni diéresis; la Ñ se conserva como letra propia. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFC')
    .toUpperCase()
    .replace(/[^Ñ]/g, (c) => c.normalize('NFD').replace(/[^A-Z]/g, ''))
}
