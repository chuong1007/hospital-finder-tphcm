import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'data/ward-rings.json'],
      manifest: {
        name: 'Hospital Finder TP.HCM',
        short_name: 'Tìm Bệnh Viện',
        description: 'Tra cứu bệnh viện BHYT & xếp hạng chuyên khoa TP.HCM',
        theme_color: '#155EEF',
        background_color: '#FCFCFD',
        display: 'standalone',
        lang: 'vi',
        start_url: '/',
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,woff2,json}'],
        // Không cache các endpoint API chứa vị trí người dùng
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
})
