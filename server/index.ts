import express from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_WORKSPACE, normalizeWorkspace } from '../src/lib/workspace';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const workspaceDir = path.join(rootDir, 'data');
const workspacePath = path.join(workspaceDir, 'workspace.json');
const port = Number(process.env.PORT || 3000);
const mode = process.argv[2] === 'serve' ? 'serve' : 'dev';

const ensureWorkspaceDirectory = async () => {
  await fs.mkdir(workspaceDir, { recursive: true });
};

const readWorkspace = async () => {
  try {
    const raw = await fs.readFile(workspacePath, 'utf8');
    return normalizeWorkspace(JSON.parse(raw));
  } catch {
    return DEFAULT_WORKSPACE;
  }
};

const writeWorkspace = async (payload: unknown) => {
  const workspace = normalizeWorkspace(payload);
  await ensureWorkspaceDirectory();
  const tempPath = `${workspacePath}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(workspace, null, 2), 'utf8');
  await fs.rename(tempPath, workspacePath);
  return workspace;
};

const createApp = async () => {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/workspace', async (_request, response) => {
    const workspace = await readWorkspace();
    response.json(workspace);
  });

  app.put('/api/workspace', async (request, response) => {
    const workspace = await writeWorkspace(request.body);
    response.json(workspace);
  });

  if (mode === 'dev') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      configFile: path.join(rootDir, 'vite.config.ts'),
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });

    app.use(vite.middlewares);
    app.use('*', async (request, response, next) => {
      try {
        const templatePath = path.join(rootDir, 'index.html');
        const template = await fs.readFile(templatePath, 'utf8');
        const html = await vite.transformIndexHtml(request.originalUrl, template);
        response.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (error) {
        vite.ssrFixStacktrace(error as Error);
        next(error);
      }
    });
  } else {
    app.use(express.static(distDir));
    app.use('*', (_request, response) => {
      response.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    // eslint-disable-next-line no-console
    console.log(`Space server running on http://0.0.0.0:${port} (${mode})`);
  });
};

void createApp();
