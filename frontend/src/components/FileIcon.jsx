import { Folder, FolderOpen } from 'lucide-react';

function Badge({ bg, color = '#fff', text, className }) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-[3px] font-bold leading-none select-none shrink-0 ${className}`}
      style={{
        backgroundColor: bg,
        color,
        fontSize: text.length > 2 ? '6.5px' : '7.5px',
        letterSpacing: '-0.02em',
      }}
    >
      {text}
    </span>
  );
}

function getFolderColor(name = '') {
  const lower = name.toLowerCase();
  if (lower === 'frontend' || lower === 'client' || lower === 'public') return 'text-sky-400';
  if (lower === 'backend' || lower === 'server' || lower === 'api') return 'text-emerald-400';
  if (lower === 'src' || lower === 'app') return 'text-indigo-400';
  if (lower === 'components') return 'text-cyan-400';
  if (lower === 'styles' || lower === 'css') return 'text-pink-400';
  if (lower === 'assets' || lower === 'images') return 'text-amber-400';
  if (lower === 'node_modules') return 'text-zinc-500';
  return 'text-indigo-400';
}

/**
 * VS Code-style colored tech-badge icons for Explorer and Editor tabs.
 */
export function FileIcon({ name = '', type = 'file', isOpen = false, className = 'w-4 h-4' }) {
  if (type === 'folder') {
    const color = getFolderColor(name);
    return isOpen ? (
      <FolderOpen className={`${className} ${color} shrink-0`} />
    ) : (
      <Folder className={`${className} ${color} shrink-0`} />
    );
  }

  const lower = name.toLowerCase();
  if (lower === 'dockerfile') return <Badge bg="#2496ED" text="DK" className={className} />;
  if (lower === 'package.json' || lower === 'package-lock.json') {
    return <Badge bg="#CB3837" text="npm" className={className} />;
  }
  if (lower.startsWith('.env')) return <Badge bg="#65A30D" text="ENV" className={className} />;
  if (lower === '.gitignore') return <Badge bg="#F05032" text="GIT" className={className} />;
  if (lower === 'vite.config.js' || lower === 'vite.config.ts') {
    return <Badge bg="#646CFF" text="VT" className={className} />;
  }

  const ext = lower.includes('.') ? lower.split('.').pop() : '';

  switch (ext) {
    case 'html':
    case 'htm':
      return <Badge bg="#E34F26" text="H5" className={className} />;
    case 'css':
      return <Badge bg="#1572B6" text="C3" className={className} />;
    case 'scss':
    case 'sass':
      return <Badge bg="#CC6699" text="SC" className={className} />;
    case 'js':
    case 'mjs':
    case 'cjs':
      return <Badge bg="#F7DF1E" color="#111827" text="JS" className={className} />;
    case 'jsx':
      return <Badge bg="#20232A" color="#61DAFB" text="JSX" className={className} />;
    case 'ts':
    case 'mts':
    case 'cts':
      return <Badge bg="#3178C6" text="TS" className={className} />;
    case 'tsx':
      return <Badge bg="#20232A" color="#61DAFB" text="TSX" className={className} />;
    case 'json':
    case 'jsonc':
      return <Badge bg="#F59E0B" color="#111827" text="{}" className={className} />;
    case 'py':
      return <Badge bg="#3776AB" text="PY" className={className} />;
    case 'java':
      return <Badge bg="#EA2D2E" text="JV" className={className} />;
    case 'cpp':
    case 'cc':
      return <Badge bg="#00599C" text="C++" className={className} />;
    case 'c':
    case 'h':
      return <Badge bg="#555555" text="C" className={className} />;
    case 'go':
      return <Badge bg="#00ADD8" text="GO" className={className} />;
    case 'rs':
      return <Badge bg="#DEA584" color="#111827" text="RS" className={className} />;
    case 'sql':
      return <Badge bg="#336791" text="SQL" className={className} />;
    case 'md':
    case 'mdx':
      return <Badge bg="#3F3F46" text="MD" className={className} />;
    case 'yml':
    case 'yaml':
      return <Badge bg="#CB171E" text="YML" className={className} />;
    case 'sh':
    case 'bash':
    case 'ps1':
      return <Badge bg="#22C55E" color="#052E16" text=">_" className={className} />;
    case 'svg':
    case 'xml':
      return <Badge bg="#F97316" text="XML" className={className} />;
    default:
      return <Badge bg="#52525B" text={ext ? ext.slice(0, 3).toUpperCase() : 'F'} className={className} />;
  }
}
