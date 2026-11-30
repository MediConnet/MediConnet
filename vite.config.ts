import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  esbuild: {
    // Quita del build de produccion los logs informativos.
    //
    // Existe un logger en shared/lib/logger.ts que ya filtra por entorno, pero
    // hay 56 llamadas directas a console.log/debug/info repartidas por el
    // codigo que se lo saltaban: en produccion la consola mostraba parametros,
    // respuestas y datos extraidos de cada peticion.
    //
    // Se conservan warn y error a proposito: son los que sirven para entender
    // un fallo en produccion, y el logger los deja pasar siempre.
    //
    // "pure" marca estas llamadas como sin efectos secundarios, de modo que el
    // minificador las elimina junto con el calculo de sus argumentos.
    pure: ['console.log', 'console.debug', 'console.info'],
  },
  build: {
    outDir: 'dist',
    sourcemap: false, // Desactivar en producción para mejor rendimiento
    minify: 'esbuild', // Usar esbuild en lugar de terser (requerido para Vercel)
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          mui: ['@mui/material', '@mui/icons-material'],
          query: ['@tanstack/react-query'],
        },
      },
    },
    chunkSizeWarningLimit: 1500, // Aumentado para evitar warnings en Vercel
  },
  server: {
    port: 5173, // Puerto por defecto de Vite (el backend usa 3000)
    strictPort: false, // Permitir usar otro puerto si 5173 está ocupado
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
})
