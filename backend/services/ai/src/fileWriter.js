import { internalFetch } from '@ai-ide/shared';

const FILE_SERVICE_URL = process.env.FILE_SERVICE_URL || 'http://localhost:8003';

function findNodeByName(nodes = [], name) {
  return nodes.find((n) => n.name.toLowerCase() === name.toLowerCase()) || null;
}

/**
 * Helper that guarantees every file path (e.g. "frontend/index.html" or "backend/server.js")
 * is created as real folders & files inside the project's root folder in MongoDB.
 */
export async function createProjectFileWriter({ projectId, userId, emit }) {
  const treeRes = await internalFetch(`${FILE_SERVICE_URL}/tree/${projectId}`, {
    method: 'GET',
    userId,
  });
  const tree = treeRes?.tree || [];

  // Locate or fall back to the project's root folder (e.g., "Calculator")
  const rootFolder = tree.find((n) => n.type === 'folder') || null;
  const rootFolderId = rootFolder ? rootFolder._id : null;

  // Cache folder path -> Mongo _id
  const folderCache = new Map();
  folderCache.set('', rootFolderId);

  const indexTree = (nodes, prefix = '') => {
    for (const node of nodes || []) {
      const rel = prefix ? `${prefix}/${node.name}` : node.name;
      if (node.type === 'folder') {
        folderCache.set(rel.toLowerCase(), node._id);
        indexTree(node.children || [], rel);
      }
    }
  };
  if (rootFolder) {
    indexTree(rootFolder.children || [], '');
  } else {
    indexTree(tree, '');
  }

  // Track existing files by relative path -> { _id, name, type }
  const fileCache = new Map();
  const indexFiles = (nodes, prefix = '') => {
    for (const node of nodes || []) {
      const rel = prefix ? `${prefix}/${node.name}` : node.name;
      if (node.type === 'file') {
        fileCache.set(rel.toLowerCase(), node);
      } else if (node.type === 'folder') {
        indexFiles(node.children || [], rel);
      }
    }
  };
  if (rootFolder) {
    indexFiles(rootFolder.children || [], '');
  } else {
    indexFiles(tree, '');
  }

  async function ensureFolder(relPath) {
    const clean = relPath
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '')
      .trim();
    if (!clean) return rootFolderId;

    const parts = clean.split('/').filter(Boolean);
    // Avoid duplicating the root folder name if model prefixes paths with e.g. "Calculator/"
    if (rootFolder && parts[0]?.toLowerCase() === rootFolder.name.toLowerCase()) {
      parts.shift();
    }
    if (parts.length === 0) return rootFolderId;

    let currentPath = '';
    let parentId = rootFolderId;

    for (const part of parts) {
      if (part === '.' || part === '..') continue;
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const key = currentPath.toLowerCase();

      if (folderCache.has(key)) {
        parentId = folderCache.get(key);
        continue;
      }

      emit('tool_start', { name: 'create_folder', args: { name: part, path: currentPath } });
      try {
        const res = await internalFetch(`${FILE_SERVICE_URL}/folder`, {
          method: 'POST',
          userId,
          body: { projectId, parentId, name: part },
        });
        const folder = res.file;
        folderCache.set(key, folder._id);
        parentId = folder._id;
        emit('file_changed', { action: 'create', type: 'folder', item: folder });
      } catch (err) {
        // Handle 409 conflict by re-fetching tree
        if (err.status === 409) {
          const fresh = await internalFetch(`${FILE_SERVICE_URL}/tree/${projectId}`, {
            method: 'GET',
            userId,
          });
          const rootFresh = fresh?.tree?.find((n) => n.type === 'folder');
          const list = rootFresh ? rootFresh.children || [] : fresh?.tree || [];
          const found = findNodeByName(list, part);
          if (found) {
            folderCache.set(key, found._id);
            parentId = found._id;
          }
        } else {
          throw err;
        }
      } finally {
        emit('tool_end', { name: 'create_folder' });
      }
    }

    return parentId;
  }

  async function writeFile(rawPath, content) {
    let clean = String(rawPath || '')
      .replace(/\\/g, '/')
      .replace(/^\/+/, '')
      .trim();
    if (!clean) return null;

    const parts = clean.split('/').filter(Boolean);
    if (rootFolder && parts[0]?.toLowerCase() === rootFolder.name.toLowerCase()) {
      parts.shift();
    }
    if (parts.length === 0) return null;

    const fileName = parts.pop();
    const folderRel = parts.join('/');
    const fullKey = (folderRel ? `${folderRel}/${fileName}` : fileName).toLowerCase();

    const parentId = await ensureFolder(folderRel);
    const existing = fileCache.get(fullKey);

    if (existing) {
      emit('tool_start', { name: 'update_file', args: { name: fileName, path: clean } });
      try {
        const res = await internalFetch(`${FILE_SERVICE_URL}/${existing._id}`, {
          method: 'PATCH',
          userId,
          body: { content: String(content ?? '') },
        });
        fileCache.set(fullKey, res.file);
        emit('file_changed', { action: 'update', type: 'file', item: res.file });
        return res.file;
      } finally {
        emit('tool_end', { name: 'update_file' });
      }
    }

    emit('tool_start', { name: 'create_file', args: { name: fileName, path: clean } });
    try {
      const res = await internalFetch(`${FILE_SERVICE_URL}/file`, {
        method: 'POST',
        userId,
        body: { projectId, parentId, name: fileName, content: String(content ?? '') },
      });
      fileCache.set(fullKey, res.file);
      emit('file_changed', { action: 'create', type: 'file', item: res.file });
      return res.file;
    } catch (err) {
      if (err.status === 409) {
        const fresh = await internalFetch(`${FILE_SERVICE_URL}/tree/${projectId}`, {
          method: 'GET',
          userId,
        });
        const rootFresh = fresh?.tree?.find((n) => n.type === 'folder');
        indexFiles(rootFresh ? rootFresh.children || [] : fresh?.tree || []);
        const refound = fileCache.get(fullKey);
        if (refound) {
          const res = await internalFetch(`${FILE_SERVICE_URL}/${refound._id}`, {
            method: 'PATCH',
            userId,
            body: { content: String(content ?? '') },
          });
          emit('file_changed', { action: 'update', type: 'file', item: res.file });
          return res.file;
        }
      }
      throw err;
    } finally {
      emit('tool_end', { name: 'create_file' });
    }
  }

  return {
    rootFolderName: rootFolder?.name || 'project',
    rootFolderId,
    tree,
    ensureFolder,
    writeFile,
  };
}

/**
 * Extracts <file path="...">content</file> blocks from an AI response.
 */
export function parseFileBlocks(text = '') {
  const files = [];
  const fileRegex = /<file\s+path=["']([^"']+)["']\s*>([\s\S]*?)<\/file>/gi;
  let match;
  while ((match = fileRegex.exec(text)) !== null) {
    const filePath = match[1].trim();
    let content = match[2];
    // Strip leading/trailing single newline if present
    if (content.startsWith('\n')) content = content.slice(1);
    if (content.endsWith('\n')) content = content.slice(0, -1);
    files.push({ path: filePath, content });
  }
  return files;
}

/**
 * Extracts plain-text summary outside <file>...</file> blocks.
 */
export function stripFileBlocks(text = '') {
  return text
    .replace(/<file\s+path=["'][^"']+["']\s*>[\s\S]*?<\/file>/gi, '')
    .replace(/<folder\s+path=["'][^"']+["']\s*\/?>/gi, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
