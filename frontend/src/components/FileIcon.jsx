import {
  FileCode2,
  FileJson,
  FileText,
  Folder,
  FolderOpen,
  FileType,
  Terminal,
  Braces,
} from 'lucide-react';

export function FileIcon({ name = '', type = 'file', isOpen = false, className = 'w-4 h-4' }) {
  if (type === 'folder') {
    return isOpen ? (
      <FolderOpen className={`${className} text-indigo-400 shrink-0`} />
    ) : (
      <Folder className={`${className} text-indigo-400 shrink-0`} />
    );
  }

  const ext = name.toLowerCase().split('.').pop();
  switch (ext) {
    case 'js':
    case 'mjs':
    case 'cjs':
    case 'jsx':
      return <FileCode2 className={`${className} text-yellow-400 shrink-0`} />;
    case 'ts':
    case 'tsx':
      return <FileCode2 className={`${className} text-blue-400 shrink-0`} />;
    case 'html':
    case 'htm':
      return <FileCode2 className={`${className} text-orange-400 shrink-0`} />;
    case 'css':
    case 'scss':
    case 'less':
      return <Braces className={`${className} text-sky-400 shrink-0`} />;
    case 'json':
      return <FileJson className={`${className} text-amber-300 shrink-0`} />;
    case 'md':
    case 'txt':
      return <FileText className={`${className} text-zinc-400 shrink-0`} />;
    case 'sh':
    case 'bash':
    case 'ps1':
      return <Terminal className={`${className} text-emerald-400 shrink-0`} />;
    default:
      return <FileType className={`${className} text-zinc-400 shrink-0`} />;
  }
}
