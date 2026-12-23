import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // GitHub Pages serves the app from /<repository-name>/. `npm run dev` stays at /.
  base: command === 'build' || isPreview ? '/studybuddy-mochi/' : '/',
  plugins: [react()],
}))
