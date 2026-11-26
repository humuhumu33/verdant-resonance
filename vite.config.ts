import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
import {prismMechanizerVitePlugin} from './scripts/prismVitePlugin.ts';

const projectRoot = fileURLToPath(new URL('.', import.meta.url));

// Where the holo's page loads the certified runtime, the engine Wasm and the
// other public files: the live Pages site. A holo's page runs in a sandboxed
// frame with no files beside it.
const holoAssetBase = process.env.HOLO_ASSET_BASE ?? 'https://afflom.github.io/verdant-resonance/';

export default defineConfig(({command, mode}) => {
  // `vite build --mode holo` writes the game into prism/view/, the page of the
  // Prism holo: one self-contained script and stylesheet, no chunks, no public
  // files, so the verified holospace can carry and run it as the app's view.
  const holo = mode === 'holo';
  const buildBase =
    process.env.GITHUB_ACTIONS === 'true' ? '/verdant-resonance/' : './';
  return {
    base: command === 'build' ? (holo ? './' : buildBase) : '/',
    ...(holo ? {define: {'import.meta.env.BASE_URL': JSON.stringify(holoAssetBase)}} : {}),
    plugins: [prismMechanizerVitePlugin(projectRoot), react(), tailwindcss()],
    resolve: {
      alias: {
        '@': projectRoot,
      },
    },
    build: holo
      ? {
          outDir: 'prism/view',
          emptyOutDir: true,
          copyPublicDir: false,
          cssCodeSplit: false,
          modulePreload: false,
          assetsInlineLimit: 0,
          chunkSizeWarningLimit: 4096,
          rollupOptions: {
            output: {
              codeSplitting: false,
              entryFileNames: 'game.js',
              assetFileNames: 'game[extname]',
            },
          },
        }
      : {
          chunkSizeWarningLimit: 650,
          rollupOptions: {
            output: {
              manualChunks(id: string) {
                if (id.includes('node_modules/three')) {
                  return 'vendor-three';
                }
                if (
                  id.includes('node_modules/react') ||
                  id.includes('node_modules/scheduler')
                ) {
                  return 'vendor-react';
                }
                if (id.includes('generatedCertifiedWasmBridge')) {
                  return 'certified-wasm-bridge';
                }
                if (id.includes('generatedPrismConstants')) {
                  return 'prism-constants';
                }
                if (id.includes('generatedPrismRuntime')) {
                  return 'prism-runtime';
                }
                if (id.includes('src/selfhost/')) {
                  return 'verdant-selfhost';
                }
                if (
                  id.includes('standardModelEngine') ||
                  id.includes('spectralColorEngine') ||
                  id.includes('parametricCompressionEngine') ||
                  id.includes('vedantaDharmaEngine') ||
                  id.includes('teleologyEngine') ||
                  id.includes('autonomousObjectivesEngine') ||
                  id.includes('mechanicalReasoningEngine') ||
                  id.includes('conservatoryCurationEngine') ||
                  id.includes('neuromorphicFunctorBus')
                ) {
                  return 'prism-domains';
                }
                return undefined;
              },
            },
          },
        },
    server: {
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true,
    },
  };
});
