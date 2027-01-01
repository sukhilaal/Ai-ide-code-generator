import { ChatOpenAI } from '@langchain/openai';
import { StateGraph, START, END, MessagesAnnotation } from '@langchain/langgraph';
import { ToolNode } from '@langchain/langgraph/prebuilt';
import { SystemMessage, HumanMessage, AIMessage } from '@langchain/core/messages';
import { SYSTEM_PROMPT, buildContextWindow } from './prompts.js';
import { createProjectTools } from './tools.js';

export function buildAgentGraph({ projectId, userId, emit }) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const modelId = process.env.OPENROUTER_MODEL || 'deepseek/deepseek-chat-v3-0324';
  const baseURL = process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1';

  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not configured');
  }

  const tools = createProjectTools({ projectId, userId, emit });

  const llm = new ChatOpenAI({
    model: modelId,
    apiKey,
    temperature: 0.2,
    maxTokens: Number(process.env.OPENROUTER_MAX_TOKENS || 4096),
    streaming: true,
    configuration: {
      baseURL,
      defaultHeaders: {
        'HTTP-Referer': process.env.OPENROUTER_APP_URL || 'http://localhost:5173',
        'X-Title': process.env.OPENROUTER_APP_NAME || 'AI Cloud IDE',
      },
    },
  }).bindTools(tools, { tool_choice: 'auto' });

  const llmForceTool = new ChatOpenAI({
    model: modelId,
    apiKey,
    temperature: 0.1,
    maxTokens: Number(process.env.OPENROUTER_MAX_TOKENS || 4096),
    streaming: true,
    configuration: {
      baseURL,
      defaultHeaders: {
        'HTTP-Referer': process.env.OPENROUTER_APP_URL || 'http://localhost:5173',
        'X-Title': process.env.OPENROUTER_APP_NAME || 'AI Cloud IDE',
      },
    },
  }).bindTools(tools, { tool_choice: 'required' });

  const callModel = async (state) => {
    const msgs = [new SystemMessage(SYSTEM_PROMPT), ...state.messages];
    const hasToolHistory = state.messages.some((m) => m._getType?.() === 'tool');

    // On the first turn, force calling get_tree so the model cannot dump code into chat
    const response = hasToolHistory
      ? await llm.invoke(msgs)
      : await llmForceTool.invoke(msgs);

    // Safety net: if the model still tried to print pseudo tool calls / code instead of calling tools
    const text = typeof response.content === 'string' ? response.content : '';
    const hasRealToolCalls = Array.isArray(response.tool_calls) && response.tool_calls.length > 0;
    if (!hasRealToolCalls && /create_file\s*\(|create_folder\s*\(|```/.test(text)) {
      const retry = await llmForceTool.invoke([
        ...msgs,
        new HumanMessage(
          'Do NOT print code blocks or pseudo tool calls in chat. Call the real function tool (create_folder, create_file, or update_file) right now with the complete file content.'
        ),
      ]);
      return { messages: [retry] };
    }

    return { messages: [response] };
  };

  const shouldContinue = (state) => {
    const last = state.messages[state.messages.length - 1];
    if (last && Array.isArray(last.tool_calls) && last.tool_calls.length > 0) {
      return 'tools';
    }
    return END;
  };

  const toolNode = new ToolNode(tools);

  const workflow = new StateGraph(MessagesAnnotation)
    .addNode('agent', callModel)
    .addNode('tools', toolNode)
    .addEdge(START, 'agent')
    .addConditionalEdges('agent', shouldContinue, ['tools', END])
    .addEdge('tools', 'agent');

  return workflow.compile();
}

export function toLangChainMessages(rawMessages = []) {
  const windowed = buildContextWindow(rawMessages);
  return windowed.map((m) =>
    m.role === 'assistant' ? new AIMessage(m.content) : new HumanMessage(m.content)
  );
}
