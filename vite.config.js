import { defineConfig } from 'vite';
import { resolve, join, extname } from 'path';
import { cpSync, existsSync, readFileSync, statSync } from 'fs';

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.md': 'text/markdown; charset=utf-8',
  '.py': 'text/plain; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

// Serve & copy self-contained static sub-apps (models/) cleanly into dist/
// Note: data/ holds raw HuggingFace audit archives (~43.29 MB) and is never fetched at runtime.
function unifiedAtlasStaticPlugin() {
  const rootDir = __dirname;
  return {
    name: 'unified-atlas-static',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0];
        if (cleanUrl === '/models/token-journey.html') return next();
        if (!cleanUrl.startsWith('/models/') && !cleanUrl.startsWith('/data/')) return next();
        let filePath = join(rootDir, cleanUrl);
        if (existsSync(filePath) && statSync(filePath).isDirectory()) {
          filePath = join(filePath, 'index.html');
        }
        if (existsSync(filePath) && statSync(filePath).isFile()) {
          const ext = extname(filePath).toLowerCase();
          res.setHeader('Content-Type', MIME_MAP[ext] || 'application/octet-stream');
          res.end(readFileSync(filePath));
          return;
        }
        next();
      });
    },
    closeBundle() {
      const outDir = resolve(rootDir, 'dist');
      const src = resolve(rootDir, 'models');
      const dest = resolve(outDir, 'models');
      if (existsSync(src)) {
        cpSync(src, dest, {
          recursive: true,
          force: true,
          filter: (p) => !p.endsWith('token-journey.html')
        });
      }
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [unifiedAtlasStaticPlugin()],
  server: {
    port: 5173,
    open: false
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 4096,
    rollupOptions: {
      input: {
        // Unified Token Factory Home, Virtual Data Center, Token Journey Cinema & Simulator
        main: resolve(__dirname, 'index.html'),
        datacenter: resolve(__dirname, 'datacenter/index.html'),
        tokenJourney: resolve(__dirname, 'models/token-journey.html'),
        simulator: resolve(__dirname, 'simulator/index.html'),
        // Software Full-Stack 3D Hall (Hub + CUDA/CANN + Dynamo/Mooncake/LMCache + Factory Ops)
        softwareHub: resolve(__dirname, 'software/index.html'),
        softwareLowLevel: resolve(__dirname, 'software/low-level-stack.html'),
        softwareDatapaths: resolve(__dirname, 'software/server-datapaths.html'),
        softwareOs: resolve(__dirname, 'software/token-factory-os.html'),
        softwareOps: resolve(__dirname, 'software/factory-ops.html'),
        // AI Infra Full-Stack 3D Academy (Hub + 6 Interactive 3D Labs)
        infraHub: resolve(__dirname, 'infra/index.html'),
        infraParallelism: resolve(__dirname, 'infra/parallelism.html'),
        infraInference: resolve(__dirname, 'infra/inference-engine.html'),
        infraKernels: resolve(__dirname, 'infra/kernels-memory.html'),
        infraSpecMoe: resolve(__dirname, 'infra/speculative-moe.html'),
        infraNetworking: resolve(__dirname, 'infra/networking-fabric.html'),
        infraEnergy: resolve(__dirname, 'infra/cluster-ops-energy.html'),
        // Hardware 3D Museum Portal + All 10 Platforms
        hardwarePortal: resolve(__dirname, 'hardware/index.html'),
        veraRubin: resolve(__dirname, 'hardware/vera-rubin-nvl72.html'),
        amdHelios: resolve(__dirname, 'hardware/amd-helios-mi455x.html'),
        tpuIronwood: resolve(__dirname, 'hardware/tpu-v7-ironwood.html'),
        atlas950: resolve(__dirname, 'hardware/atlas-950-superpod.html'),
        cerebrasWse3: resolve(__dirname, 'hardware/cerebras-wse3.html'),
        gb300: resolve(__dirname, 'hardware/gb300.html'),
        dgxb200: resolve(__dirname, 'hardware/dgx-b200.html'),
        rtx6000d: resolve(__dirname, 'hardware/rtx-pro-6000d.html'),
        cm384: resolve(__dirname, 'hardware/cloudmatrix-384.html'),
        ascend950dt: resolve(__dirname, 'hardware/ascend-950dt.html')
      }
    }
  }
});
