import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node'; 

// https://astro.build/config
export default defineConfig({
  output: 'server',
  adapter: node({
      mode: 'standalone'
  }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    server: {
      allowedHosts: [
        'dashboard-aura-gateway.jesusjbriceno.dev',
        'api-aura-gateway.jesusjbriceno.dev'
      ]
    },
    ssr: {
      noExternal: ['@astrojs/node']
    }
  },
  build: {
    target: 'esnext'
  },
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en', 'it', 'fr', 'pt', 'de'],
    routing: {
      prefixDefaultLocale: false
    }
  }
});
