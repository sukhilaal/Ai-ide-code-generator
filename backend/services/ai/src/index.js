import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import {
  connectDB,
  disconnectDB,
  getRedisClient,
  closeRedis,
  refreshUserSession,
  requireInternalAuth,
  requireUser,
  asyncHandler,
  errorHandler,
  notFoundHandler,
  createUserModel,
  createProjectModel,
} from '@ai-ide/shared';
import { buildAgentGraph, toLangChainMessages } from './agent.js';
import { extractTextContent } from './prompts.js';

const PORT = Number(process.env.PORT || 8004);
const AI_CREDIT_COST = Number(process.env.AI_CREDIT_COST || 10);

const User = createUserModel();
const Project = createProjectModel();

const app = express();
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({
    service: 'ai',
    status: 'ok',
    model: process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat-v3-0324',
    creditCost: AI_CREDIT_COST,
    timestamp: new Date().toISOString(),
  });
});

app.use(requireInternalAuth);
app.use(requireUser);

function sseWrite(res, event, data) {
  if (res.writableEnded || res.destroyed) return;
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

// POST /chat - SSE streaming AI coding agent
app.post(
  '/chat',
  asyncHandler(async (req, res) => {
    const { projectId, messages } = req.body || {};

    if (!projectId || !mongoose.isValidObjectId(projectId)) {
      return res.status(400).json({ error: 'Valid projectId is required' });
    }
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'messages array is required' });
    }

    // Ownership check
    const project = await Project.findOne({ _id: projectId, owner: req.userId }).lean();
    if (!project) {
      return res.status(404).json({ error: 'Project not found or access denied' });
    }

    // Atomic credit deduction
    const updatedUser = await User.findOneAndUpdate(
      { _id: req.userId, credits: { $gte: AI_CREDIT_COST } },
      { $inc: { credits: -AI_CREDIT_COST } },
      { new: true }
    ).lean();

    if (!updatedUser) {
      return res.status(402).json({
        error: `Insufficient credits. Each AI generation costs ${AI_CREDIT_COST} credits.`,
      });
    }

    await refreshUserSession(req.userId, { credits: updatedUser.credits });

    // Prepare SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseWrite(res, 'credits', { credits: updatedUser.credits });

    const abortController = new AbortController();
    let clientDisconnected = false;

    req.on('close', () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        abortController.abort();
      }
    });

    const emit = (event, payload) => {
      if (!clientDisconnected) {
        sseWrite(res, event, payload);
      }
    };

    try {
      const graph = buildAgentGraph({
        projectId,
        userId: req.userId,
        emit,
      });

      const lcMessages = toLangChainMessages(messages);
      const stream = graph.streamEvents(
        { messages: lcMessages },
        {
          version: 'v2',
          signal: abortController.signal,
          recursionLimit: 60,
        }
      );

      for await (const event of stream) {
        if (clientDisconnected) break;

        if (event.event === 'on_chat_model_stream') {
          const chunk = event.data?.chunk;
          const text = extractTextContent(chunk?.content);
          if (text) {
            emit('text', { delta: text });
          }
        } else if (event.event === 'on_tool_start') {
          emit('tool_start', {
            name: event.name,
            args: event.data?.input || {},
          });
        } else if (event.event === 'on_tool_end') {
          emit('tool_end', {
            name: event.name,
          });
        }
      }

      if (!clientDisconnected) {
        emit('done', { credits: updatedUser.credits });
      }
    } catch (err) {
      if (clientDisconnected || err.name === 'AbortError') {
        console.log('[ai] client disconnected, stream aborted cleanly');
      } else {
        console.error('[ai] generation error:', err);
        // Refund credits on generation failure
        try {
          const refunded = await User.findByIdAndUpdate(
            req.userId,
            { $inc: { credits: AI_CREDIT_COST } },
            { new: true }
          ).lean();
          if (refunded) {
            await refreshUserSession(req.userId, { credits: refunded.credits });
            emit('credits', { credits: refunded.credits, refunded: true });
          }
        } catch (refundErr) {
          console.error('[ai] failed to refund credits:', refundErr.message);
        }
        emit('error', {
          error: err.message || 'AI generation failed. Credits have been refunded.',
        });
      }
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  })
);

app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  getRedisClient(process.env.REDIS_URL);
  await connectDB(process.env.MONGODB_URI, 'ai');
  app.listen(PORT, () => {
    console.log(`[ai] listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[ai] fatal startup error:', err);
  process.exit(1);
});

async function shutdown() {
  await disconnectDB();
  await closeRedis();
  process.exit(0);
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
