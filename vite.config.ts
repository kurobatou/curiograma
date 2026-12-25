import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** Escribe dist/sw.js con la lista de archivos del sitio. La versión cambia solo si cambia algún archivo. */
function sinConexion(): Plugin {
  return {
    name: 'sin-conexion',
    apply: 'build',
    closeBundle() {
      const archivos = readdirSync('dist', { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile() && f.name !== 'sw.js')
        .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/'))
        .sort()
      const plantilla = readFileSync('src/sin-conexion.js', 'utf8')
      const huella = createHash('sha256').update(plantilla)
      for (const f of archivos) huella.update(f).update(readFileSync(f))
      const lista = archivos.map((f) => f.replace('dist/', './').replace('./index.html', './'))
      writeFileSync(
        'dist/sw.js',
        plantilla.replace('__VERSION__', huella.digest('hex').slice(0, 12)).replace('__ARCHIVOS__', JSON.stringify(lista)),
      )
    },
  }
}

// base relativa: el sitio funciona en cualquier carpeta de un hosting estático
export default defineConfig({ base: './', plugins: [react(), sinConexion()] })
