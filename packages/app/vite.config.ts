import path from 'path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { mockscenePersistencePlugin } from './src/vite/mockscenePersistencePlugin';
import { wsRelayPlugin } from './src/vite/wsRelayPlugin';

const webPort = Number(process.env['MOCKSCENE_WEB_PORT']) || 5173;
const relayPort = process.env['MOCKSCENE_RELAY_PORT'] ?? '5174';

export default defineConfig({
  plugins: [react(), tailwindcss(), wsRelayPlugin(), mockscenePersistencePlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    __MOCKSCENE_RELAY_PORT__: JSON.stringify(String(relayPort)),
  },
  server: {
    port: webPort,
    strictPort: true,
  },
});
