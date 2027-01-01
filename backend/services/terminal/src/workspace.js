import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { isSafeSegment, resolveSafePath } from '@ai-ide/shared';

const WORKSPACE_ROOT = path.join(os.tmpdir(), process.env.WORKSPACE_APP_DIR || 'ai-cloud-ide');

export async function getProjectWorkspaceDir(projectId) {
  if (!isSafeSegment(String(projectId))) {
    throw new Error('Invalid projectId for workspace');
  }
  const dir = resolveSafePath(WORKSPACE_ROOT, String(projectId));
  await fs.mkdir(dir, { recursive: true });
  return dir;
}

/**
 * Recursively writes the database file tree into the project workspace directory,
 * validating every file and folder name against path traversal.
 */
export async function syncTreeToDisk(workspaceDir, nodes, currentRelParts = []) {
  for (const node of nodes || []) {
    if (!node || !node.name) continue;
    if (!isSafeSegment(node.name)) {
      console.warn(`[terminal] skipped unsafe path segment: "${node.name}"`);
      continue;
    }

    const nextParts = [...currentRelParts, node.name];
    const targetPath = resolveSafePath(workspaceDir, ...nextParts);

    if (node.type === 'folder') {
      await fs.mkdir(targetPath, { recursive: true });
      if (Array.isArray(node.children)) {
        await syncTreeToDisk(workspaceDir, node.children, nextParts);
      }
    } else if (node.type === 'file') {
      await fs.mkdir(path.dirname(targetPath), { recursive: true });
      await fs.writeFile(targetPath, typeof node.content === 'string' ? node.content : '', 'utf8');
    }
  }
}
