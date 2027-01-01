import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import {
  connectDB,
  disconnectDB,
  requireInternalAuth,
  requireUser,
  asyncHandler,
  errorHandler,
  notFoundHandler,
  isSafeSegment,
  getExtension,
  getLanguageFromName,
  createFileModel,
  createProjectModel,
} from '@ai-ide/shared';

const PORT = Number(process.env.PORT || 8003);
const File = createFileModel();
const Project = createProjectModel();

async function assertProjectOwner(projectId, userId) {
  if (!mongoose.isValidObjectId(projectId)) {
    const err = new Error('Invalid projectId');
    err.status = 400;
    throw err;
  }
  const project = await Project.findOne({ _id: projectId, owner: userId }).lean();
  if (!project) {
    const err = new Error('Project not found or access denied');
    err.status = 404;
    throw err;
  }
  return project;
}

function buildTree(docs, includeContent = false) {
  const map = new Map();
  const roots = [];

  for (const doc of docs) {
    const node = {
      _id: String(doc._id),
      projectId: String(doc.projectId),
      parentId: doc.parentId ? String(doc.parentId) : null,
      name: doc.name,
      type: doc.type,
      extension: doc.extension || '',
      language: doc.language || 'plaintext',
      ...(includeContent && doc.type === 'file' ? { content: doc.content || '' } : {}),
      ...(doc.type === 'folder' ? { children: [] } : {}),
    };
    map.set(node._id, node);
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      const parent = map.get(node.parentId);
      if (parent.children) {
        parent.children.push(node);
      }
    } else {
      roots.push(node);
    }
  }

  const sortNodes = (list) => {
    list.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const item of list) {
      if (item.children) sortNodes(item.children);
    }
  };

  sortNodes(roots);
  return roots;
}

async function deleteRecursive(fileDoc) {
  if (fileDoc.type === 'folder') {
    const children = await File.find({
      projectId: fileDoc.projectId,
      parentId: fileDoc._id,
    });
    for (const child of children) {
      await deleteRecursive(child);
    }
  }
  await File.deleteOne({ _id: fileDoc._id });
}

const app = express();
app.use(express.json({ limit: '5mb' }));

app.get('/health', (_req, res) => {
  res.json({ service: 'file', status: 'ok', timestamp: new Date().toISOString() });
});

app.use(requireInternalAuth);
app.use(requireUser);

// Internal route: create root folder when a project is created
app.post(
  '/internal/root-folder',
  asyncHandler(async (req, res) => {
    const { projectId, name = 'root' } = req.body || {};
    await assertProjectOwner(projectId, req.userId);

    const existing = await File.findOne({ projectId, parentId: null, type: 'folder' });
    if (existing) {
      return res.json({ folder: existing });
    }

    const folder = await File.create({
      projectId,
      parentId: null,
      name: isSafeSegment(name) ? name.trim() : 'root',
      type: 'folder',
      extension: '',
      language: 'plaintext',
      content: '',
    });

    res.status(201).json({ folder });
  })
);

// Internal route: delete all files belonging to a project
app.delete(
  '/internal/project/:projectId',
  asyncHandler(async (req, res) => {
    const { projectId } = req.params;
    if (!mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ error: 'Invalid projectId' });
    }
    const result = await File.deleteMany({ projectId });
    res.json({ ok: true, deletedCount: result.deletedCount });
  })
);

// GET /tree/:projectId - nested tree structure
app.get(
  '/tree/:projectId',
  asyncHandler(async (req, res) => {
    const { projectId } = req.params;
    const includeContent = req.query.includeContent === 'true';
    await assertProjectOwner(projectId, req.userId);

    const projection = includeContent ? undefined : { content: 0 };
    const docs = await File.find({ projectId }, projection).lean();
    const tree = buildTree(docs, includeContent);

    res.json({ tree, flatCount: docs.length });
  })
);

// POST /folder - create folder
app.post(
  '/folder',
  asyncHandler(async (req, res) => {
    const { projectId, parentId = null, name } = req.body || {};
    await assertProjectOwner(projectId, req.userId);

    if (!isSafeSegment(name)) {
      return res.status(400).json({ error: 'Invalid folder name' });
    }

    let resolvedParentId = null;
    if (parentId) {
      if (!mongoose.isValidObjectId(parentId)) {
        return res.status(400).json({ error: 'Invalid parentId' });
      }
      const parent = await File.findOne({ _id: parentId, projectId, type: 'folder' }).lean();
      if (!parent) {
        return res.status(404).json({ error: 'Parent folder not found' });
      }
      resolvedParentId = parent._id;
    }

    const dup = await File.findOne({
      projectId,
      parentId: resolvedParentId,
      name: name.trim(),
    }).lean();
    if (dup) {
      return res.status(409).json({ error: `Item "${name.trim()}" already exists in this folder` });
    }

    const folder = await File.create({
      projectId,
      parentId: resolvedParentId,
      name: name.trim(),
      type: 'folder',
      extension: '',
      language: 'plaintext',
      content: '',
    });

    res.status(201).json({ file: folder });
  })
);

// POST /file - create file
app.post(
  '/file',
  asyncHandler(async (req, res) => {
    const { projectId, parentId = null, name, content = '' } = req.body || {};
    await assertProjectOwner(projectId, req.userId);

    if (!isSafeSegment(name)) {
      return res.status(400).json({ error: 'Invalid file name' });
    }

    let resolvedParentId = null;
    if (parentId) {
      if (!mongoose.isValidObjectId(parentId)) {
        return res.status(400).json({ error: 'Invalid parentId' });
      }
      const parent = await File.findOne({ _id: parentId, projectId, type: 'folder' }).lean();
      if (!parent) {
        return res.status(404).json({ error: 'Parent folder not found' });
      }
      resolvedParentId = parent._id;
    }

    const trimmed = name.trim();
    const dup = await File.findOne({
      projectId,
      parentId: resolvedParentId,
      name: trimmed,
    }).lean();
    if (dup) {
      return res.status(409).json({ error: `File "${trimmed}" already exists in this folder` });
    }

    const file = await File.create({
      projectId,
      parentId: resolvedParentId,
      name: trimmed,
      type: 'file',
      extension: getExtension(trimmed),
      language: getLanguageFromName(trimmed),
      content: typeof content === 'string' ? content : '',
    });

    res.status(201).json({ file });
  })
);

// GET /:id - get single file or folder
app.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const file = await File.findById(id).lean();
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    await assertProjectOwner(String(file.projectId), req.userId);
    res.json({ file });
  })
);

// PATCH /:id - rename or update content
app.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const file = await File.findById(id);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    await assertProjectOwner(String(file.projectId), req.userId);

    if (req.body?.name !== undefined) {
      if (!isSafeSegment(req.body.name)) {
        return res.status(400).json({ error: 'Invalid name' });
      }
      const nextName = req.body.name.trim();
      const dup = await File.findOne({
        _id: { $ne: file._id },
        projectId: file.projectId,
        parentId: file.parentId,
        name: nextName,
      }).lean();
      if (dup) {
        return res.status(409).json({ error: `Item "${nextName}" already exists here` });
      }
      file.name = nextName;
      if (file.type === 'file') {
        file.extension = getExtension(nextName);
        file.language = getLanguageFromName(nextName);
      }
    }

    if (req.body?.content !== undefined && file.type === 'file') {
      file.content = typeof req.body.content === 'string' ? req.body.content : '';
    }

    await file.save();
    res.json({ file });
  })
);

// DELETE /:id - delete file or folder recursively
app.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const file = await File.findById(id);
    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    await assertProjectOwner(String(file.projectId), req.userId);
    await deleteRecursive(file);

    res.json({ ok: true, id: String(file._id), type: file.type });
  })
);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  await connectDB(process.env.MONGODB_URI, 'file');
  app.listen(PORT, () => {
    console.log(`[file] listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[file] fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  await disconnectDB();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
