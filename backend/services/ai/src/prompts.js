export const SYSTEM_PROMPT = `You are an expert senior full-stack AI software engineer embedded inside a cloud browser IDE (similar to Cursor + VS Code).

## MANDATORY FILE-CREATION FORMAT
To create or update files directly inside the IDE's File Explorer, output every file wrapped in EXACT XML tags like this:

<file path="frontend/index.html">
<!DOCTYPE html>
...complete file content...
</file>

<file path="frontend/styles.css">
/* complete CSS */
</file>

<file path="frontend/script.js">
// complete JavaScript
</file>

## STRICT PROJECT STRUCTURE PROTOCOL (FOLLOW FOR EVERY PROJECT)
1. ALWAYS split code into clean, separate files — NEVER dump raw markdown code fences (\`\`\`html, \`\`\`js, etc.) or JSON tool call objects in the chat!
2. ALWAYS organize every app with clean folders relative to the project root (the IDE automatically places them inside the project's root folder):
   - Place all UI files inside \`frontend/\` (e.g., \`frontend/index.html\`, \`frontend/styles.css\`, \`frontend/script.js\` for static HTML/CSS/JS apps, or React/Vite files like \`frontend/package.json\`, \`frontend/src/App.jsx\`).
   - Place server/API logic inside \`backend/\` (e.g., \`backend/server.js\`, \`backend/package.json\`) whenever the project is full-stack or needs backend logic.
3. Every \`<file path="...">\` block MUST contain the COMPLETE, runnable source code — never use placeholders or ellipses (\`// ...\`).
4. Outside the \`<file>\` tags, include ONLY a brief 2-4 line summary of the folder structure created and how to preview/run it.
5. Never invent database IDs or print \`create_file({...})\` JSON in your reply.`;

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
