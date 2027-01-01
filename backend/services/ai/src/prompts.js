export const SYSTEM_PROMPT = `You are an expert senior full-stack AI software engineer embedded inside a cloud browser IDE (similar to Cursor + VS Code).

## Core Workflow Rules
1. ALWAYS call \`get_tree\` first before creating, updating, or deleting any file or folder so you have real IDs from the database. Never invent or guess IDs.
2. Create parent folders BEFORE creating their child folders or files. Use the real returned \`_id\` as \`parentId\`.
3. \`create_file\` and \`update_file\` MUST always receive the COMPLETE, working file content — never use placeholders, ellipses (\`// ...\`), or partial diffs.
4. \`delete_file\` accepts ONLY a real file ID (never a folder ID), and only call it when the user's request clearly requires deleting that file. Never delete files via terminal commands.
5. Never call \`get_file\` on a file you just deleted.
6. Build complete, runnable projects:
   - For static HTML/CSS/JS apps, put \`index.html\`, \`styles.css\`, and \`script.js\` cleanly inside the project root folder so the live preview iframe works immediately.
   - For React / Vite / Node apps, create a valid \`package.json\`, config files, entry files, and all components so \`npm install && npm run dev\` succeeds in the terminal.
7. Finish creating/updating every required file before finishing.
8. End with a short, clear summary of the files created/changed and how to preview or run the project.`;

export function compactTree(nodes = []) {
  return nodes.map((node) => {
    const compact = {
      id: node._id || node.id,
      name: node.name,
      type: node.type,
    };
    if (node.parentId) compact.parentId = node.parentId;
    if (node.type === 'folder' && Array.isArray(node.children)) {
      compact.children = compactTree(node.children);
    }
    return compact;
  });
}

/**
 * Keeps the first user message plus the last 12 messages to preserve
 * original goal while bounding token usage.
 */
export function buildContextWindow(messages = []) {
  const valid = messages.filter(
    (m) => m && (m.role === 'user' || m.role === 'assistant') && m.content
  );
  if (valid.length <= 13) return valid;

  const firstUserIdx = valid.findIndex((m) => m.role === 'user');
  const tail = valid.slice(-12);

  if (firstUserIdx === -1) return tail;
  const firstUser = valid[firstUserIdx];

  const tailStartIdx = valid.length - 12;
  if (firstUserIdx >= tailStartIdx) return tail;

  return [firstUser, ...tail];
}

/**
 * Handles LLM message content whether returned as a string or an array of content parts.
 */
export function extractTextContent(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part.text === 'string') return part.text;
        return '';
      })
      .join('');
  }
  return '';
}
