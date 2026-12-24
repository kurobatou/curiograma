import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// base relativa: el sitio funciona en cualquier carpeta de un hosting estático
export default defineConfig({ base: './', plugins: [react()] })
