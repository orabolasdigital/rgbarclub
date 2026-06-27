import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  const buildDate = new Date();
  const monthsDiff = (buildDate.getFullYear() - 2026) * 12 + (buildDate.getMonth() - 5);
  const minorVersion = Math.max(1, monthsDiff + 1);
  const versionString = `2.${minorVersion}`;
  const formattedDate = `${buildDate.getDate().toString().padStart(2, '0')}/${(buildDate.getMonth()+1).toString().padStart(2, '0')}/${buildDate.getFullYear()} ${buildDate.getHours().toString().padStart(2, '0')}:${buildDate.getMinutes().toString().padStart(2, '0')}`;

  return {
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(versionString),
      'import.meta.env.VITE_APP_BUILD_DATE': JSON.stringify(formattedDate),
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
