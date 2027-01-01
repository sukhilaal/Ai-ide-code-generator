import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import { ChatOpenAI } from '@langchain/openai';
import { SystemMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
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
import {
  SYSTEM_PROMPT,
  compactTree,
  buildContextWindow,
  extractTextContent,
} from './prompts.js';
import {
  createProjectFileWriter,
  parseFileBlocks,
  stripFileBlocks,
} from './fileWriter.js';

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

// POST /chat - SSE streaming AI coding agent that creates real folders & files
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
      const apiKey = process.env.OPENROUTER_API_KEY;
      const modelId = process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat-v3-0324';
      const baseURL = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';

      if (!apiKey) {
        throw new Error('OPENROUTER_API_KEY is not configured');
      }

      // 1. Inspect project tree first and prepare real file writer
      emit('tool_start', { name: 'get_tree', args: { project: project.name } });
      const writer = await createProjectFileWriter({
        projectId,
        userId: req.userId,
        emit,
      });
      emit('tool_end', { name: 'get_tree' });

      const treeContext = JSON.stringify(compactTree(writer.tree || []));
      const systemMsg = new SystemMessage(
        `${SYSTEM_PROMPT}\n\n## Current Project\n- Project name: ${project.name}\n- Existing file tree (compact):\n${treeContext}`
      );

      const windowed = buildContextWindow(messages);
      const lcMessages = [
        systemMsg,
        ...windowed.map((m) =>
          m.role === 'assistant' ? new AIMessage(m.content) : new HumanMessage(m.content)
        ),
      ];

      const llm = new ChatOpenAI({
        model: modelId,
        apiKey,
        temperature: 0.2,
        maxTokens: Number(process.env.OPENROUTER_MAX_TOKENS || 4096),
        streaming: false,
        configuration: {
          baseURL,
          defaultHeaders: {
            'HTTP-Referer': process.env.OPENROUTER_APP_URL || 'http://localhost:5173',
            'X-Title': process.env.OPENROUTER_APP_NAME || 'AI Cloud IDE',
          },
        },
      });

      emit('text', { delta: 'Planning project structure and generating files...\n' });

      const response = await llm.invoke(lcMessages, { signal: abortController.signal });
      const fullText = extractTextContent(response?.content);

      // 2. Parse <file path="...">...</file> blocks and write REAL files/folders to MongoDB
      const files = parseFileBlocks(fullText);
      const createdPaths = [];

      for (const f of files) {
        if (clientDisconnected) break;
        const saved = await writer.writeFile(f.path, f.content);
        if (saved) createdPaths.push(f.path);
      }

      if (!clientDisconnected) {
        const cleanSummary = stripFileBlocks(fullText);
        if (createdPaths.length > 0) {
          const list = createdPaths.map((p) => `• ${p}`).join('\n');
          emit('text', {
            delta: `\nCreated/updated ${createdPaths.length} file(s) inside "${writer.rootFolderName}":\n${list}\n\n${cleanSummary || 'Switch to the Preview tab for static HTML/CSS/JS apps, or run commands in the Terminal below.'}`,
          });
        } else {
          // If it's a pure conversational question (no files requested)
          emit('text', { delta: cleanSummary || fullText });
        }

        emit('done', { credits: updatedUser.credits, filesCreated: createdPaths });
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
