function slugify(text) {
  return (
    text
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^\p{Letter}\p{Number}\-_]+/gu, '')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  );
}

function textOf(node) {
  if (node.type === 'text') return node.value;
  if (!node.children) return '';
  return node.children.map(textOf).join('');
}

function isWhitespace(node) {
  return node.type === 'text' && /^\s*$/.test(node.value);
}

/**
 * 在 Astro 的默认标题 ID 插件之前运行：不再重复生成 ID，
 * 而是为 h2-h4 生成稳定 ID 并追加锚点链接，同时把独立图片包成 figure。
 */
export function rehypeContent() {
  return (tree) => {
    const used = new Set();
    const uniqueId = (text) => {
      const base = slugify(text);
      let candidate = base;
      let n = 2;
      while (used.has(candidate)) candidate = `${base}-${n++}`;
      used.add(candidate);
      return candidate;
    };

    const visit = (node) => {
      if (!node.children) return;
      for (let i = 0; i < node.children.length; i++) {
        const child = node.children[i];
        if (child.type !== 'element') {
          visit(child);
          continue;
        }

        if (/^h[234]$/.test(child.tagName)) {
          child.properties = child.properties || {};
          if (typeof child.properties.id !== 'string') {
            child.properties.id = uniqueId(textOf(child));
          }
          const id = child.properties.id;
          child.children.push({
            type: 'element',
            tagName: 'a',
            properties: {
              className: ['heading-anchor'],
              href: `#${id}`,
              ariaLabel: '链接到本节',
              'data-heading-anchor': '',
            },
            children: [],
          });
          visit(child);
          continue;
        }

        if (child.tagName === 'p') {
          const meaningful = child.children.filter((item) => !isWhitespace(item));
          const only = meaningful.length === 1 ? meaningful[0] : null;
          if (only && only.type === 'element' && only.tagName === 'img') {
            const alt = typeof only.properties?.alt === 'string' ? only.properties.alt : '';
            const title = typeof only.properties?.title === 'string' ? only.properties.title : '';
            const caption = alt || title;
            const figure = {
              type: 'element',
              tagName: 'figure',
              properties: { className: ['article-figure'], 'data-figure': '' },
              children: [only],
            };
            if (caption) {
              figure.children.push({
                type: 'element',
                tagName: 'figcaption',
                properties: {},
                children: [{ type: 'text', value: caption }],
              });
            }
            node.children[i] = figure;
            continue;
          }
        }

        visit(child);
      }
    };

    visit(tree);
  };
}
