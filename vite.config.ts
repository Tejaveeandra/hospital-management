import { defineConfig, transformWithEsbuild, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const GATEWAY_TARGET = process.env.VITE_GATEWAY_URL || 'https://localhost:9191';

const GATEWAY_PATHS = [
  '/users',
  '/patients',
  '/appointments',
  '/doctors',
  '/prescriptions',
  '/payments',
  '/hospital-charges',
  '/medicine-store',
  '/api',
  '/audit',
  '/departments',
  '/branches',
  '/leaves',
  '/hr',
  '/diagnostics',
  '/surgeries',
  '/admin/sub-departments',
  '/fhir',
];

/**
 * Allows legacy Create React App .js files containing JSX syntax to compile cleanly in Vite.
 */
function treatJsFilesAsJsx(): Plugin {
  return {
    name: 'treat-js-files-as-jsx',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.match(/\/src\/.*\.js$/)) return null;
      return transformWithEsbuild(code, id, {
        loader: 'jsx',
        jsx: 'automatic',
      });
    },
  };
}

const proxyConfig: Record<string, { target: string; changeOrigin: boolean; secure: boolean; ws: boolean }> = {};
for (const prefix of GATEWAY_PATHS) {
  proxyConfig[prefix] = {
    target: GATEWAY_TARGET,
    changeOrigin: true,
    secure: false,
    ws: true,
  };
}

export default defineConfig({
  plugins: [treatJsFilesAsJsx(), react()],
  server: {
    port: 3001,
    strictPort: false,
    proxy: proxyConfig,
  },
  build: {
    outDir: 'build',
    sourcemap: false,
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
  define: {
    'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV || 'development'),
    'process.env.REACT_APP_API_URL': JSON.stringify(process.env.VITE_API_URL || ''),
    'process.env.REACT_APP_RAJA_ENCRYPTION_KEY': JSON.stringify(process.env.VITE_RAJA_ENCRYPTION_KEY || ''),
    'process.env.REACT_APP_RAJA_SIGNING_KEY': JSON.stringify(process.env.VITE_RAJA_SIGNING_KEY || ''),
  },
});

