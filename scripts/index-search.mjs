import { globSync, readFileSync, existsSync } from 'node:fs';
import { createIndex, close } from 'pagefind';

const paths = globSync(['algorithm/*/index.html', 'ml/*/index.html'], { cwd: 'dist' });
if (!paths.length) {
  if (existsSync('dist/pagefind')) throw Error('空站点残留旧搜索索引');
  console.log('没有文章，跳过搜索索引');
} else {
  const check = ({ errors }) => {
    if (errors.length) throw Error(errors.join('\n'));
  };
  try {
    const result = await createIndex();
    check(result);
    for (const path of paths) {
      const content = readFileSync('dist/' + path, 'utf8');
      if (!/<article\b[^>]*\bdata-pagefind-body\b/.test(content)) throw Error('缺少正文标记 ' + path);
      const url = '/' + path.replaceAll('\\', '/').replace(/index\.html$/, '');
      check(await result.index.addHTMLFile({ url, content }));
    }
    check(await result.index.writeFiles({ outputPath: 'dist/pagefind' }));
    console.log('Pagefind 已索引 ' + paths.length + ' 篇文章');
  } finally {
    await close();
  }
}
