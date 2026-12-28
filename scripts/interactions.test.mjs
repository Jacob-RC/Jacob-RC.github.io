import test from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import React, { act } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { App, render, posts } from '../.server/entry-server.js';

async function mount(path, reduced = false) {
  const dom = new JSDOM(`<div id="root">${render(path)}</div>`, { url: `https://blog.test${path}` });
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  window.matchMedia = query => ({ matches: reduced && query === '(prefers-reduced-motion: reduce)', addEventListener() {}, removeEventListener() {} });
  const errors = [];
  let root;
  await act(async () => { root = hydrateRoot(document.getElementById('root'), React.createElement(App, { path }), { onRecoverableError: error => errors.push(error) }); });
  const dispatch = async (element, event) => act(async () => { element.dispatchEvent(event); });
  const click = async (element, options = {}) => {
    const event = new window.PointerEvent('click', { bubbles: true, cancelable: true, ...options });
    // Record React's decision before blocking navigation in jsdom.
    let prevented;
    window.addEventListener('click', () => {
      prevented = event.defaultPrevented;
      event.preventDefault();
    }, { once: true });
    await dispatch(element, event);
    return prevented;
  };
  return { errors, dispatch, click, async close() { await act(async () => root.unmount()); dom.window.close(); } };
}

test('The library hydrates and previews books on hover and keyboard focus', async () => {
  const app = await mount('/');
  try {
    assert.deepEqual(app.errors, []);
    const book = document.querySelector('.book');
    await app.dispatch(book, new window.PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    const tooltip = book.querySelector('[role="tooltip"]');
    assert.equal(book.getAttribute('aria-describedby'), tooltip.id);
    assert.equal(tooltip.querySelector('strong').textContent, book.getAttribute('aria-label'));
    assert.equal(tooltip.querySelector('strong').nextSibling.textContent, posts[0].description);
    await app.dispatch(book, new window.PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse' }));
    assert(!document.querySelector('[role="tooltip"]'));
    await act(async () => book.focus());
    assert(book.querySelector('[role="tooltip"]'));
    await app.dispatch(book, new window.KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }));
    assert(!book.hasAttribute('aria-describedby'));
    assert(!document.querySelector('[role="tooltip"]'));
  } finally { await app.close(); }
});

test('Books and recommendations open the matching book and reset on history restoration', async () => {
  const app = await mount('/');
  try {
    for (const link of [document.querySelector('.book'), document.querySelector('.note')]) {
      assert(await app.click(link));
      assert.equal(document.querySelector('.book.opening').href, link.href);
      await app.dispatch(window, new window.Event('pageshow'));
      assert(!document.querySelector('.opening, .backdrop'));
    }
  } finally { await app.close(); }
});

test('Touch previews a book on the first tap and opens it on the second', async () => {
  const app = await mount('/');
  try {
    const book = document.querySelector('.book');
    assert(await app.click(book, { pointerType: 'touch' }));
    assert(book.querySelector('[role="tooltip"]'));
    assert(!document.querySelector('.opening'));
    assert(await app.click(book, { pointerType: 'touch' }));
    assert(book.classList.contains('opening'));
    assert(!document.querySelector('[role="tooltip"]'));
  } finally { await app.close(); }
});

test('Modified clicks and reduced motion preserve native links', async () => {
  for (const reduced of [false, true]) {
    const app = await mount('/', reduced);
    try {
      for (const link of [document.querySelector('.book'), document.querySelector('.note')]) {
        assert.equal(await app.click(link, { metaKey: !reduced }), false);
        assert(!document.querySelector('.opening'));
      }
    } finally { await app.close(); }
  }
});

test('Back to library closes a directly linked article into the matching year and returns focus', async () => {
  const post = posts.at(-1);
  const app = await mount(post.path);
  try {
    let frame;
    window.requestAnimationFrame = callback => { frame = callback; };
    window.cancelAnimationFrame = () => {};
    const back = document.querySelector('.article-view .back');
    assert.equal(await app.click(back, { metaKey: true }), false);
    assert(await app.click(back));
    assert(document.querySelector('.closing .front-board'));
    await act(async () => frame());
    const book = document.querySelector('.returning .opening');
    assert.equal(book.id, post.slug);
    assert.equal(book.closest('.bookshelf').querySelector('h2').textContent, post.date.slice(0, 4));
    await app.dispatch(book.querySelector('.volume'), new window.Event('animationend', { bubbles: true }));
    assert.equal(document.activeElement, book);
    assert(!document.querySelector('.closing, .returning, .opening, .backdrop'));
    assert.equal(window.location.pathname, '/');
  } finally { await app.close(); }
});

test('The reader hydrates Markdown and turns spreads by button and keyboard', async () => {
  const app = await mount(posts[0].path);
  try {
    assert.deepEqual(app.errors, []);
    const article = document.querySelector('.article-view');
    assert.equal(article.querySelector('.back').getAttribute('href'), `/#${posts[0].slug}`);
    const flow = article.querySelector('.page-flow');
    assert(flow.querySelector('.post-content').textContent.trim().length > 0);
    flow.style.columnCount = '2';
    flow.style.columnGap = '40px';
    Object.defineProperties(flow, { clientWidth: { value: 960 }, scrollWidth: { value: 1960 } });
    await app.dispatch(window, new window.Event('resize'));

    const previous = article.querySelector('.reader-controls [aria-label="Previous page"]');
    const next = article.querySelector('.reader-controls [aria-label="Next page"]');
    const status = article.querySelector('[aria-live="polite"]');
    const first = status.textContent;
    assert(previous.disabled && !next.disabled);
    await app.click(next);
    assert(!previous.disabled && next.disabled);
    assert.notEqual(status.textContent, first);
    await app.dispatch(article, new window.KeyboardEvent('keydown', { bubbles: true, key: 'ArrowLeft' }));
    assert(previous.disabled && !next.disabled);
    assert.equal(status.textContent, first);
  } finally { await app.close(); }
});

test('The free-will equation renders with its cancellation stroke and accessible math', async () => {
  const app = await mount('/posts/free-will/');
  try {
    assert.deepEqual(app.errors, []);
    const equation = document.querySelector('.post-content .katex-display');
    assert.ok(equation, 'Expected typeset display math');
    assert.match(equation.querySelector('.katex-html').textContent, /effort\s*∝\s*outcome/);
    assert.ok(equation.querySelector('svg line'));
    assert.ok(equation.querySelector('math menclose[notation="updiagonalstrike"]'));
  } finally { await app.close(); }
});

test('Phone swipes turn pages, preserve progress on rotation and leave zoomed panning alone', async () => {
  const app = await mount(posts[0].path);
  try {
    const flow = document.querySelector('.page-flow');
    const status = document.querySelector('.reader-controls [aria-live]');
    const resize = async (width, columns, pages) => {
      flow.style.columnCount = String(columns);
      Object.defineProperties(flow, {
        clientWidth: { value: width, configurable: true },
        scrollWidth: { value: width * pages / columns, configurable: true },
      });
      await app.dispatch(window, new window.Event('resize'));
    };
    const swipe = async (dx, dy) => {
      const start = { clientX: 150, clientY: 200 };
      const end = { clientX: 150 + dx, clientY: 200 + dy };
      await app.dispatch(flow, new window.TouchEvent('touchstart', { bubbles: true, touches: [start] }));
      await app.dispatch(flow, new window.TouchEvent('touchend', { bubbles: true, changedTouches: [end] }));
    };
    await resize(300, 1, 4);
    await swipe(-100, 0);
    await swipe(0, -100);
    assert.equal(status.textContent, '3 / 4');
    await resize(600, 2, 8);
    assert.equal(status.textContent, '5–6 / 8');
    await resize(300, 1, 4);
    assert.equal(status.textContent, '3 / 4');
    window.visualViewport = { scale: 2 };
    await swipe(0, 100);
    assert.equal(status.textContent, '3 / 4');
    window.visualViewport.scale = 1;
    await swipe(100, 0);
    assert.equal(status.textContent, '2 / 4');
  } finally { await app.close(); }
});

test('Scrolling over code turns a book page and scrollable tables still scroll first', async () => {
  const app = await mount(posts.find(post => post.markdown.includes('```')).path);
  try {
    const flow = document.querySelector('.page-flow');
    const status = document.querySelector('.reader-controls [aria-live]');
    const code = flow.querySelector('pre code');
    const block = document.createElement('table');
    flow.append(block);
    Object.defineProperties(flow, { clientWidth: { value: 320 }, scrollWidth: { value: 960 } });
    Object.defineProperties(block, { clientHeight: { value: 100 }, scrollHeight: { value: 300 } });
    await app.dispatch(window, new window.Event('resize'));
    const scroll = (timeStamp, deltaY, options = {}, target = flow) => {
      const event = new window.WheelEvent('wheel', { bubbles: true, deltaY, ...options });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      return app.dispatch(target, event);
    };
    await scroll(0, 100, { ctrlKey: true });
    await scroll(10, 90, { deltaX: 110 });
    await scroll(20, 26, {}, code);
    assert.equal(status.textContent, '1 / 3');
    await scroll(30, 34, {}, code);
    await scroll(80, 100, {}, code);
    assert.equal(status.textContent, '2 / 3');
    await scroll(350, 100, {}, block);
    block.scrollTop = 200;
    await scroll(400, 100, {}, block);
    assert.equal(status.textContent, '2 / 3');
    await scroll(700, 100, {}, block);
    assert.equal(status.textContent, '3 / 3');
    await scroll(800, -3, { deltaMode: 1 });
    assert.equal(status.textContent, '2 / 3');
  } finally { await app.close(); }
});

test('Markdown front matter supplies metadata without appearing in the body', async () => {
  const { parseArticle } = await import('../src/parseArticle.js');
  const post = parseArticle('content/articles/example.md', '---\ntitle: "Notes: ideas & lessons"\ndate: "2026-11-22"\ndescription: "A preview: first impressions."\n---\n\nHello world.');
  assert.equal(post.title, 'Notes: ideas & lessons');
  assert.equal(post.date, '2026-11-22');
  assert.equal(post.description, 'A preview: first impressions.');
  assert.equal(post.path, '/posts/example/');
  assert.equal(post.markdown, 'Hello world.');
  assert.equal(post.minutes, 1);
  const header = '---\ntitle: Test\ndate: "2026-11-22"\n';
  assert.equal(parseArticle('short.md', header + '---\nFirst line.\nSecond line.').description, 'First line.');
  assert.equal(parseArticle('long.md', header + '---\n' + 'x'.repeat(150)).description, 'x'.repeat(140));
  assert.throws(() => parseArticle('bad.md', header + 'description: " "\n---\nBody'), /description/);
  assert.throws(() => parseArticle('bad.md', 'No metadata'), /front matter/);
  assert.throws(() => parseArticle('bad.md', '---\ntitle: Test\ndate: nope\n---\nBody'), /date/);
  assert.throws(() => parseArticle('bad.md', '---\ndate: "2026-11-22"\n---\nBody'), /title/);
});
