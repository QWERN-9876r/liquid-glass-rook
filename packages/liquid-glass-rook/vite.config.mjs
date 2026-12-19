import { rook } from 'rooklang/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [rook({ declarations: false, profile: false })],
})
