// Vite is used only by the optional legacy catalog export tool.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({ plugins: [react()], ssr: { noExternal: true } })
