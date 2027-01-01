import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import {
  connectDB,
  disconnectDB,
  getRedisClient,
  closeRedis,
  requireInternalAuth,
  requireUser,
  asyncHandler,
  errorHandler,
  notFoundHandler,
  internalFetch,
  createProjectModel,
} from '@ai-ide/shared';

const PORT = Number(process.env.PORT || 8002);
const FILE_SERVICE_URL = process.env.FILE_SERVICE_URL || 'http://localhost:8003';
const CACHE_TTL = 120; // seconds

const Project = createProjectModel();

const allCacheKey = (userId) => `projects:${userId}:all`;
const starredCacheKey = (userId) => `projects:${userId}:starred`;

async function invalidateUserProjectCaches(userId) {
  const redis = getRedisClient();
  await redis.del(allCacheKey(userId), starredCacheKey(userId));
}

const app = express();
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ service: 'project', status: 'ok', timestamp: new Date().toISOString() });
});

app.use(requireInternalAuth);
app.use(requireUser);

// POST / - create project + root folder in file service
app.post(
  '/',
  asyncHandler(async (req, res) => {
    const { name, description = '' } = req.body || {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const project = await Project.create({
      owner: req.userId,
      name: name.trim(),
      description: String(description || '').trim(),
      starred: false,
      lastOpenedAt: new Date(),
    });

    // Create the root folder in the file service
    try {
      await internalFetch(`${FILE_SERVICE_URL}/internal/root-folder`, {
        method: 'POST',
        userId: req.userId,
        body: { projectId: String(project._id), name: project.name },
      });
    } catch (err) {
      // Roll back project if root folder creation fails
      await Project.deleteOne({ _id: project._id });
      throw err;
    }

    await invalidateUserProjectCaches(req.userId);
    res.status(201).json({ project });
  })
);

// GET / - list all projects for current user (Redis cached)
app.get(
  '/',
  asyncHandler(async (req, res) => {
    const redis = getRedisClient();
    const key = allCacheKey(req.userId);
    const cached = await redis.get(key);
    if (cached) {
      return res.json({ projects: JSON.parse(cached), cached: true });
    }

    const projects = await Project.find({ owner: req.userId })
      .sort({ updatedAt: -1 })
      .lean();

    await redis.set(key, JSON.stringify(projects), 'EX', CACHE_TTL);
    res.json({ projects, cached: false });
  })
);

// GET /starred - list starred projects (Redis cached)
app.get(
  '/starred',
  asyncHandler(async (req, res) => {
    const redis = getRedisClient();
    const key = starredCacheKey(req.userId);
    const cached = await redis.get(key);
    if (cached) {
      return res.json({ projects: JSON.parse(cached), cached: true });
    }

    const projects = await Project.find({ owner: req.userId, starred: true })
      .sort({ updatedAt: -1 })
      .lean();

    await redis.set(key, JSON.stringify(projects), 'EX', CACHE_TTL);
    res.json({ projects, cached: false });
  })
);

// GET /:id - get one project (ownership verified)
app.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    const project = await Project.findOneAndUpdate(
      { _id: id, owner: req.userId },
      { $set: { lastOpenedAt: new Date() } },
      { new: true }
    ).lean();

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({ project });
  })
);

// PATCH /:id/star - toggle or set starred state
app.patch(
  '/:id/star',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    const existing = await Project.findOne({ _id: id, owner: req.userId });
    if (!existing) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const nextStarred =
      typeof req.body?.starred === 'boolean' ? req.body.starred : !existing.starred;
    existing.starred = nextStarred;
    await existing.save();

    await invalidateUserProjectCaches(req.userId);
    res.json({ project: existing });
  })
);

// PATCH /:id - update name/description
app.patch(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    const updates = {};
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      updates.name = req.body.name.trim();
    }
    if (typeof req.body?.description === 'string') {
      updates.description = req.body.description.trim();
    }

    const project = await Project.findOneAndUpdate(
      { _id: id, owner: req.userId },
      { $set: updates },
      { new: true }
    ).lean();

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await invalidateUserProjectCaches(req.userId);
    res.json({ project });
  })
);

// DELETE /:id - delete project and all its files
app.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: 'Invalid project ID' });
    }

    const project = await Project.findOneAndDelete({ _id: id, owner: req.userId });
    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    try {
      await internalFetch(`${FILE_SERVICE_URL}/internal/project/${id}`, {
        method: 'DELETE',
        userId: req.userId,
      });
    } catch (err) {
      console.error(`[project] failed to delete files for project ${id}:`, err.message);
    }

    await invalidateUserProjectCaches(req.userId);
    res.json({ ok: true, id });
  })
);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  getRedisClient(process.env.REDIS_URL);
  await connectDB(process.env.MONGODB_URI, 'project');
  app.listen(PORT, () => {
    console.log(`[project] listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[project] fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  await disconnectDB();
  await closeRedis();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
