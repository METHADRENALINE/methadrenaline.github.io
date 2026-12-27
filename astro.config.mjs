import { defineConfig } from 'astro/config';

const target = process.env.OBSERVER_URL || 'http://127.0.0.1:8791';

export default defineConfig({
  site: 'https://methadrenaline.github.io',
  output: 'static',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  vite: { server: { proxy: { '/api': { target } } } }
});
