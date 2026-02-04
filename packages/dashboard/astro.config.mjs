import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@astrojs/tailwind';

export default defineConfig({
  output: 'hybrid',
  integrations: [
    react(),
    tailwind({
      applyBaseStyles: false,
    }),
  ],
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en', 'it', 'fr', 'pt', 'de'],
    routing: {
      prefixDefaultLocale: false
    }
  }
});
