// Convert Atlassian Document Format (Jira descriptions and comments) to plain text.
// The agent and the quote guard both work on this text, so the conversion must be stable.

const BLOCK_NODES = new Set([
  'paragraph', 'heading', 'blockquote', 'codeBlock', 'listItem', 'tableCell', 'tableHeader', 'panel', 'rule',
]);

export function adfToText(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  const parts = [];
  walk(node, parts);
  return parts.join('').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}

function walk(node, parts) {
  if (Array.isArray(node)) {
    node.forEach((child) => walk(child, parts));
    return;
  }
  switch (node.type) {
    case 'text':
      parts.push(node.text ?? '');
      return;
    case 'hardBreak':
      parts.push('\n');
      return;
    case 'mention':
      parts.push(node.attrs?.text ?? '@someone');
      return;
    case 'emoji':
      parts.push(node.attrs?.text ?? node.attrs?.shortName ?? '');
      return;
    case 'inlineCard':
    case 'blockCard':
      parts.push(node.attrs?.url ?? '');
      return;
    default:
      break;
  }
  if (node.content) walk(node.content, parts);
  if (BLOCK_NODES.has(node.type)) parts.push('\n');
}
