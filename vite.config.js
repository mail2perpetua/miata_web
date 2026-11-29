import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

const MEDIA_FILE = /\.(?:jpe?g|png|gif|webp|avif|svg|ico|mp4|m4v|webm)$/i;

/**
 * Website images and videos load in the pages, but opening one directly in a tab (a pasted URL, "Open image in new
 * tab") is refused: browsers mark such requests Sec-Fetch-Mode: navigate. The production web server does the same
 * (miata-api/docs/deployment.md); this gives `npm run dev` and `npm run preview` that behaviour too.
 */
function refuseDirectMedia() {
  const middleware = (req, res, next) => {
    if (req.headers['sec-fetch-mode'] !== 'navigate' || !MEDIA_FILE.test((req.url || '').split('?')[0])) return next();
    res.statusCode = 403;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end('Forbidden');
  };
  return {
    name: 'miata-refuse-direct-media',
    configureServer: (server) => void server.middlewares.use(middleware),
    configurePreviewServer: (server) => void server.middlewares.use(middleware),
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  // Where the development server forwards /api (the miata-api server).
  const apiProxyTarget = env.VITE_API_PROXY_TARGET || 'http://localhost:5000';

  return {
    plugins: [react(), ...(env.VITE_CONTENT_PROTECTION === 'false' ? [] : [refuseDirectMedia()])],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': apiProxyTarget },
    },
    preview: {
      port: 4173,
      proxy: { '/api': apiProxyTarget },
    },
    build: {
      outDir: 'dist',
      // public/assets holds the website theme files; bundles go to their own folder.
      assetsDir: 'static',
      sourcemap: false,
      chunkSizeWarningLimit: 700,
    },
    test: { environment: 'node', include: ['src/**/*.test.js'] },
  };
});
