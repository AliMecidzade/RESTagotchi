import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      include: [
        'src/api/**/*.js',
        'src/hooks/**/*.js',
        'src/utils/**/*.js',
        'src/components/FatalErrorModal.jsx',
        'src/components/CreatePetScreen.jsx',
        'src/components/StatsWindow.jsx',
        'src/components/Taskbar.jsx',
        'src/components/FeedModal.jsx',
        'src/components/GamesModal.jsx',
        'src/components/PetStage.jsx',
        'src/components/PongModal.jsx',
        'src/components/GameWindow.jsx',
        'src/components/BoardModal.jsx',
      ],
    },
  },
})
