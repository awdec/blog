import { strict as assert } from 'node:assert';
import { beijingDate, isPostVisible, parsePostId } from '../src/lib/content-rules.ts';

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
    console.log(`PASS  ${name}`);
  } catch (error) {
    results.push({ name, ok: false });
    console.log(`FAIL  ${name} — ${error.message}`);
  }
}

test('解析合法文章 ID', () => {
  assert.deepEqual(parsePostId('algorithm/dijkstra-heap'), {
    channel: 'algorithm',
    slug: 'dijkstra-heap',
  });
  assert.deepEqual(parsePostId('ml/diffusion-forward'), {
    channel: 'ml',
    slug: 'diffusion-forward',
  });
});

test('拒绝非法文章 ID', () => {
  for (const id of [
    'algorithm/Bad_Dir',
    'algorithm/UPPER',
    'algorithm/foo-',
    'algorithm/-foo',
    'algorithm/foo_bar',
    'algorithm/a/b',
    'other/foo',
    'ml',
  ]) {
    assert.equal(parsePostId(id), null, id);
  }
});

test('北京时间零点跨日边界', () => {
  assert.equal(beijingDate(new Date('2026-12-30T15:59:59.999Z')), '2026-12-30');
  assert.equal(beijingDate(new Date('2026-12-30T16:00:00.000Z')), '2026-12-31');
  assert.equal(beijingDate(new Date('2026-12-31T15:59:59.000Z')), '2026-12-31');
});

test('公开文章：到期当天可见，前一天与未来日期不可见', () => {
  const post = { draft: false, published: '2026-12-31' };
  assert.equal(isPostVisible(post, '2026-12-31', 'production'), true);
  assert.equal(isPostVisible(post, '2026-12-31', 'prototype'), true);
  assert.equal(isPostVisible(post, '2026-12-30', 'production'), false);
  assert.equal(isPostVisible(post, '2026-12-30', 'prototype'), false);
  assert.equal(isPostVisible(post, '2026-12-30', 'dev'), true);
});

test('三种模式的内容可见性表', () => {
  const today = '2026-12-31';
  const publicPost = { draft: false, published: '2026-12-20' };
  const draftPost = { draft: true, published: '2026-12-20' };
  const prototypePost = { draft: true, prototype: true, published: '2026-12-20' };
  const futurePost = { draft: false, published: '2027-01-01' };

  assert.equal(isPostVisible(publicPost, today, 'dev'), true);
  assert.equal(isPostVisible(publicPost, today, 'prototype'), true);
  assert.equal(isPostVisible(publicPost, today, 'production'), true);

  assert.equal(isPostVisible(draftPost, today, 'dev'), true);
  assert.equal(isPostVisible(draftPost, today, 'prototype'), false);
  assert.equal(isPostVisible(draftPost, today, 'production'), false);

  assert.equal(isPostVisible(prototypePost, today, 'dev'), true);
  assert.equal(isPostVisible(prototypePost, today, 'prototype'), true);
  assert.equal(isPostVisible(prototypePost, today, 'production'), false);

  assert.equal(isPostVisible(futurePost, today, 'dev'), true);
  assert.equal(isPostVisible(futurePost, today, 'prototype'), false);
  assert.equal(isPostVisible(futurePost, today, 'production'), false);
});

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
if (failed.length > 0) process.exit(1);
