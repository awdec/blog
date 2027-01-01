const CALLOUT_LABELS = {
  note: '注意',
  tip: '提示',
  important: '重要',
  warning: '警告',
  caution: '危险',
};

const CALLOUT_TYPES = {
  note: 'note',
  info: 'note',
  注意: 'note',
  tip: 'tip',
  hint: 'tip',
  提示: 'tip',
  important: 'important',
  重要: 'important',
  warning: 'warning',
  warn: 'warning',
  警告: 'warning',
  caution: 'caution',
  danger: 'caution',
  危险: 'caution',
};

function isWhitespaceText(node) {
  return node.type === 'text' && /^\s*$/.test(node.value);
}

function parseMarker(paragraph) {
  if (!paragraph.children) return null;
  const textIndex = paragraph.children.findIndex(
    (child) => child.type === 'text' && child.value.trim() !== '',
  );
  if (textIndex === -1) return null;
  const textNode = paragraph.children[textIndex];
  const match = /^\s*\[!([A-Za-z\u4e00-\u9fff]+)\](?:[ \t]+([^\r\n]*))?(?:\r?\n|$)/.exec(textNode.value);
  if (!match) return null;
  const rawType = match[1];
  const type = CALLOUT_TYPES[rawType.toLowerCase()] ?? CALLOUT_TYPES[rawType];
  if (!type) return null;
  const title = (match[2] ?? '').trim();
  const rest = textNode.value.slice(match[0].length);
  return { type, title, textIndex, rest };
}

function trimWhitespaceEdges(children) {
  const next = [...children];
  while (next.length > 0 && isWhitespaceText(next[0])) next.shift();
  while (next.length > 0 && isWhitespaceText(next[next.length - 1])) next.pop();
  return next;
}

/**
 * Turn GitHub-style blockquote alerts into themed callouts:
 * > [!TIP]
 * > 提示内容
 *
 * Works for both Markdown and MDX because it runs as a rehype plugin.
 */
export function rehypeCallout() {
  return (tree) => {
    const visit = (node) => {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child.type !== 'element') {
          visit(child);
          continue;
        }
        if (child.tagName !== 'blockquote' || !child.children) {
          visit(child);
          continue;
        }
        const firstIndex = child.children.findIndex((item) => !isWhitespaceText(item));
        const first = firstIndex === -1 ? null : child.children[firstIndex];
        if (!first || first.type !== 'element' || first.tagName !== 'p') {
          visit(child);
          continue;
        }
        const marker = parseMarker(first);
        if (!marker) {
          visit(child);
          continue;
        }

        const { type, title, textIndex, rest } = marker;
        if (rest.trim() === '') {
          first.children.splice(textIndex, 1);
        } else {
          first.children[textIndex].value = rest;
        }

        const bodyChildren = [...child.children];
        const firstHasContent = first.children.some(
          (item) => item.type !== 'text' || item.value.trim() !== '',
        );
        if (!firstHasContent) bodyChildren.splice(firstIndex, 1);

        const callout = {
          type: 'element',
          tagName: 'div',
          properties: {
            className: ['callout', `callout-${type}`],
            'data-callout': type,
            role: 'note',
          },
          children: [
            {
              type: 'element',
              tagName: 'div',
              properties: { className: ['callout-title'] },
              children: [{ type: 'text', value: title || CALLOUT_LABELS[type] }],
            },
            {
              type: 'element',
              tagName: 'div',
              properties: { className: ['callout-body'] },
              children: trimWhitespaceEdges(bodyChildren),
            },
          ],
        };

        node.children[i] = callout;
        visit(callout);
      }
    };

    visit(tree);
  };
}
