import { tool } from '@langchain/core/tools';
import { z } from 'zod';
import { internalFetch } from '@ai-ide/shared';
import { compactTree } from './prompts.js';

const FILE_SERVICE_URL = process.env.FILE_SERVICE_URL || 'http://localhost:8003';

export function createProjectTools({ projectId, userId, emit }) {
  const getTreeTool = tool(
    async () => {
      const data = await internalFetch(`${FILE_SERVICE_URL}/tree/${projectId}`, {
        method: 'GET',
        userId,
      });
      const compact = compactTree(data.tree || []);
      return JSON.stringify({ tree: compact });
    },
    {
      name: 'get_tree',
      description:
        'Returns the compact file and folder tree (IDs, names, types, no file content) for the current project. Call this first before creating, updating, or deleting anything.',
      schema: z.object({}),
    }
  );

  const getFileTool = tool(
    async ({ fileId }) => {
      const data = await internalFetch(`${FILE_SERVICE_URL}/${fileId}`, {
        method: 'GET',
        userId,
      });
      const f = data.file;
      if (!f || f.type !== 'file') {
        return JSON.stringify({ error: 'Requested ID is not a file.' });
      }
      return JSON.stringify({
        id: f._id,
        name: f.name,
        parentId: f.parentId,
        language: f.language,
        content: f.content || '',
      });
    },
    {
      name: 'get_file',
      description:
        'Reads the full content of a single file using its real file ID from get_tree. Do not call on a folder or on a file you just deleted.',
      schema: z.object({
        fileId: z.string().min(1).describe('The real MongoDB _id of the file to read.'),
      }),
    }
  );

  const createFolderTool = tool(
    async ({ name, parentId }) => {
      const data = await internalFetch(`${FILE_SERVICE_URL}/folder`, {
        method: 'POST',
        userId,
        body: { projectId, parentId: parentId || null, name },
      });
      const folder = data.file;
      emit('file_changed', { action: 'create', type: 'folder', item: folder });
      return JSON.stringify({
        id: folder._id,
        name: folder.name,
        parentId: folder.parentId,
        type: 'folder',
      });
    },
    {
      name: 'create_folder',
      description:
        'Creates a new folder inside parentId (from get_tree or a previously created folder). Always create parent folders before their children.',
      schema: z.object({
        name: z.string().min(1).describe('Folder name only (no slashes or path separators).'),
        parentId: z
          .string()
          .nullable()
          .optional()
          .describe('Real _id of the parent folder, or null to create at project top level.'),
      }),
    }
  );

  const createFileTool = tool(
    async ({ name, parentId, content }) => {
      const data = await internalFetch(`${FILE_SERVICE_URL}/file`, {
        method: 'POST',
        userId,
        body: { projectId, parentId: parentId || null, name, content },
      });
      const file = data.file;
      emit('file_changed', { action: 'create', type: 'file', item: file });
      return JSON.stringify({
        id: file._id,
        name: file.name,
        parentId: file.parentId,
        type: 'file',
      });
    },
    {
      name: 'create_file',
      description:
        'Creates a new file with COMPLETE, runnable content inside parentId. Never pass partial content or placeholder comments.',
      schema: z.object({
        name: z.string().min(1).describe('File name with extension (no slashes).'),
        parentId: z
          .string()
          .nullable()
          .optional()
          .describe('Real _id of the parent folder, or null to place at project top level.'),
        content: z.string().describe('The complete file content.'),
      }),
    }
  );

  const updateFileTool = tool(
    async ({ fileId, content, name }) => {
      const body = { content };
      if (name) body.name = name;
      const data = await internalFetch(`${FILE_SERVICE_URL}/${fileId}`, {
        method: 'PATCH',
        userId,
        body,
      });
      const file = data.file;
      emit('file_changed', { action: 'update', type: 'file', item: file });
      return JSON.stringify({
        id: file._id,
        name: file.name,
        parentId: file.parentId,
        updated: true,
      });
    },
    {
      name: 'update_file',
      description:
        'Overwrites an existing file with COMPLETE new content using its real file ID. Optionally renames it.',
      schema: z.object({
        fileId: z.string().min(1).describe('Real _id of the existing file to update.'),
        content: z.string().describe('The complete updated file content.'),
        name: z.string().optional().describe('Optional new filename if renaming.'),
      }),
    }
  );

  const deleteFileTool = tool(
    async ({ fileId }) => {
      // Safety check: verify target is actually a file, never a folder
      const existing = await internalFetch(`${FILE_SERVICE_URL}/${fileId}`, {
        method: 'GET',
        userId,
      });
      if (!existing?.file || existing.file.type !== 'file') {
        return JSON.stringify({ error: 'delete_file can only delete a file, never a folder.' });
      }
      await internalFetch(`${FILE_SERVICE_URL}/${fileId}`, {
        method: 'DELETE',
        userId,
      });
      emit('file_changed', {
        action: 'delete',
        type: 'file',
        item: { _id: fileId, name: existing.file.name, parentId: existing.file.parentId },
      });
      return JSON.stringify({ deleted: true, id: fileId, name: existing.file.name });
    },
    {
      name: 'delete_file',
      description:
        'Deletes a single file using its real file ID from get_tree. NEVER pass a folder ID. Only use when the user explicitly requests deletion.',
      schema: z.object({
        fileId: z.string().min(1).describe('Real _id of the file (not folder) to delete.'),
      }),
    }
  );

  return [
    getTreeTool,
    getFileTool,
    createFolderTool,
    createFileTool,
    updateFileTool,
    deleteFileTool,
  ];
}
