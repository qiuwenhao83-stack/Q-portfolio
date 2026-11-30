import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

function inlineBrowserEntry() {
  return {
    name: 'inline-browser-entry',
    apply: 'build',
    async closeBundle() {
      const outputDir = resolve(process.cwd(), 'dist');
      const htmlPath = resolve(outputDir, 'index.html');
      let html = await readFile(htmlPath, 'utf8');

      const scriptTag = html.match(/<script\b[^>]*type="module"[^>]*src="([^"]+\.js)"[^>]*><\/script>/);
      const styleTag = html.match(/<link\b(?=[^>]*rel="stylesheet")[^>]*>/);

      if (!scriptTag || !styleTag) {
        throw new Error('Could not find the built JavaScript and stylesheet in dist/index.html');
      }

      const scriptPath = resolve(outputDir, scriptTag[1].replace(/^\.\//, ''));
      const stylePath = resolve(outputDir, styleTag[0].match(/href="([^"]+\.css)"/)?.[1]?.replace(/^\.\//, ''));
      const [script, style] = await Promise.all([
        readFile(scriptPath, 'utf8'),
        readFile(stylePath, 'utf8'),
      ]);

      const inlineScript = `<script type="module">${script.replace(/<\/script/gi, '<\\/script')}</script>`;
      const inlineStyle = `<style>${style.replace(/<\/style/gi, '<\\/style')}</style>`;
      html = html.replace(scriptTag[0], () => inlineScript);
      html = html.replace(styleTag[0], () => inlineStyle);
      await writeFile(htmlPath, html);
    },
  };
}

function visualEditorPersistence() {
  return {
    name: 'visual-editor-persistence',
    configureServer(server) {
      server.middlewares.use('/__portfolio-editor/save', (request, response, next) => {
        if (request.method !== 'POST') {
          next();
          return;
        }

        let body = '';
        request.setEncoding('utf8');
        request.on('data', (chunk) => {
          body += chunk;
          if (body.length > 1024 * 1024) request.destroy();
        });
        request.on('end', async () => {
          try {
            const layout = JSON.parse(body || '{}');
            await writeFile(resolve(process.cwd(), 'src/editor-layout.json'), `${JSON.stringify(layout, null, 2)}\n`, 'utf8');
            response.statusCode = 200;
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(JSON.stringify({ saved: true }));
          } catch (error) {
            response.statusCode = 400;
            response.setHeader('Content-Type', 'application/json; charset=utf-8');
            response.end(JSON.stringify({ saved: false, message: error.message }));
          }
        });
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), visualEditorPersistence(), inlineBrowserEntry()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    headers: { 'X-Portfolio-Id': 'qiu-wenhao-portfolio' },
  },
});
