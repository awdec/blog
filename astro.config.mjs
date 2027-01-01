import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import expressiveCode from 'astro-expressive-code';
import tailwindcss from '@tailwindcss/vite';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { rehypeContent } from './src/lib/rehype-content.mjs';
import { rehypeCallout } from './src/lib/rehype-callout.mjs';

const prototypeDemo = process.env.PROTOTYPE_DEMO === '1';

export default defineConfig({
  site: 'https://awdec.online',
  base: '/blog',
  output: 'static',
  integrations: [
    expressiveCode({
      themes: ['github-dark', 'github-light'],
      useDarkModeMediaQuery: false,
      themeCssSelector: (theme) => (theme.type === 'dark' ? '[data-theme="dark"]' : '[data-theme="light"]'),
      styleOverrides: {
        borderRadius: '0.5rem',
        codeFontSize: '0.9rem',
        uiFontSize: '0.75rem',
      },
    }),
    react(),
    mdx(),
  ],
  vite: {
    plugins: [tailwindcss()],
    define: {
      __PROTOTYPE_DEMO__: JSON.stringify(prototypeDemo),
    },
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex, rehypeCallout, rehypeContent],
    }),
  },
});
