import path from 'path';

const EXTENSION_LANGUAGE_MAP = {
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascript',
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  tsx: 'typescript',
  html: 'html',
  htm: 'html',
  css: 'css',
  scss: 'scss',
  sass: 'scss',
  less: 'less',
  json: 'json',
  jsonc: 'json',
  md: 'markdown',
  mdx: 'markdown',
  py: 'python',
  java: 'java',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  hpp: 'cpp',
  cs: 'csharp',
  go: 'go',
  rs: 'rust',
  rb: 'ruby',
  php: 'php',
  sh: 'shell',
  bash: 'shell',
  zsh: 'shell',
  ps1: 'powershell',
  sql: 'sql',
  yml: 'yaml',
  yaml: 'yaml',
  xml: 'xml',
  svg: 'xml',
  toml: 'ini',
  ini: 'ini',
  env: 'ini',
  txt: 'plaintext',
  gitignore: 'plaintext',
  dockerfile: 'dockerfile',
};

export function getExtension(filename = '') {
  const lower = filename.toLowerCase().trim();
  if (lower === 'dockerfile') return 'dockerfile';
  const ext = path.extname(lower).replace(/^\./, '');
  return ext;
}

export function getLanguageFromName(filename = '') {
  const lower = filename.toLowerCase().trim();
  if (lower === 'dockerfile') return 'dockerfile';
  if (lower.startsWith('.env')) return 'ini';
  const ext = getExtension(lower);
  return EXTENSION_LANGUAGE_MAP[ext] || 'plaintext';
}
