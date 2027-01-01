import path from 'path';

const FORBIDDEN_NAMES = new Set(['.', '..', '', '.git']);

/**
 * Validates a single file or folder name against path traversal and unsafe characters.
 */
export function isSafeSegment(name) {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (!trimmed || FORBIDDEN_NAMES.has(trimmed)) return false;
  if (trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('\0')) return false;
  if (trimmed.includes('..')) return false;
  // Disallow Windows reserved drive patterns like C:
  if (/^[a-zA-Z]:/.test(trimmed)) return false;
  return true;
}

/**
 * Resolves relative segments inside baseDir and guarantees the target stays within baseDir.
 */
export function resolveSafePath(baseDir, ...segments) {
  for (const seg of segments) {
    if (!isSafeSegment(seg)) {
      throw new Error(`Unsafe path segment rejected: "${seg}"`);
    }
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, ...segments);
  const rel = path.relative(resolvedBase, resolvedTarget);
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Path traversal detected');
  }
  return resolvedTarget;
}
