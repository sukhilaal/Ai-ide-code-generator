import { useState, useMemo } from 'react';
import { Maximize2, Minimize2, RefreshCw } from 'lucide-react';

function flattenFiles(nodes, acc = []) {
  for (const n of nodes || []) {
    if (n.type === 'file') acc.push(n);
    if (n.type === 'folder' && n.children) flattenFiles(n.children, acc);
  }
  return acc;
}

export default function PreviewPane({ tree = [], tabs = [], runToken = 0 }) {
  const [fullscreen, setFullscreen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const srcDoc = useMemo(() => {
    const allFiles = flattenFiles(tree);
    const tabMap = new Map(tabs.map((t) => [t._id, t.content]));

    const getContent = (file) => {
      if (!file) return '';
      if (tabMap.has(file._id)) return tabMap.get(file._id);
      return file.content || '';
    };

    const htmlFile =
      allFiles.find((f) => f.name.toLowerCase() === 'index.html') ||
      allFiles.find((f) => f.extension === 'html');

    if (!htmlFile) {
      return `<!doctype html><html><body style="font-family:sans-serif;background:#18181b;color:#a1a1aa;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;text-align:center;padding:24px;">
        <div>
          <h3 style="color:#f4f4f5;margin:0 0 8px;">No static index.html found</h3>
          <p style="font-size:13px;">Preview supports static HTML/CSS/JS projects.<br/>For React, Vite, or Node apps, run <code>npm install && npm run dev</code> in the Terminal below.</p>
        </div>
      </body></html>`;
    }

    const cssFiles = allFiles.filter((f) => f.extension === 'css');
    const jsFiles = allFiles.filter((f) => f.extension === 'js' && !f.name.endsWith('.config.js'));

    let html = getContent(htmlFile);
    const cssBundle = cssFiles.map((f) => getContent(f)).join('\n');
    const jsBundle = jsFiles.map((f) => getContent(f)).join('\n');

    if (cssBundle) {
      const styleTag = `<style>\n${cssBundle}\n</style>`;
      html = html.includes('</head>') ? html.replace('</head>', `${styleTag}\n</head>`) : `${styleTag}\n${html}`;
    }

    if (jsBundle) {
      const scriptTag = `<script>\n${jsBundle}\n</script>`;
      html = html.includes('</body>') ? html.replace('</body>', `${scriptTag}\n</body>`) : `${html}\n${scriptTag}`;
    }

    return html;
  }, [tree, tabs]);

  return (
    <div
      className={
        fullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-white dark:bg-zinc-950'
          : 'h-full flex flex-col bg-white dark:bg-zinc-950'
      }
    >
      <div className="h-8 px-3 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-900 flex items-center justify-between text-xs text-zinc-500 shrink-0">
        <span>Live Static Preview (sandboxed iframe)</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800"
            title="Reload preview"
            type="button"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setFullscreen((v) => !v)}
            className="p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-800"
            title={fullscreen ? 'Exit fullscreen' : 'Fullscreen preview'}
            type="button"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      <iframe
        key={`${runToken}-${reloadKey}`}
        title="Live Preview"
        sandbox="allow-scripts allow-forms allow-modals"
        srcDoc={srcDoc}
        className="w-full flex-1 border-0 bg-white"
      />
    </div>
  );
}
