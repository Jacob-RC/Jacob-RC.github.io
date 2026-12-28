import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { books } from './data';
import { BookCover, closedBookSize, Icon } from './Library';

// Preserve the explicit heading IDs carried over from the original blog.
function headingIds() {
  return tree => {
    for (const node of tree.children) {
      if (node.type !== 'heading') continue;
      const last = node.children.at(-1);
      if (last?.type !== 'text') continue;
      const match = last.value.match(/\s*\{#([^}]+)\}$/);
      if (match) {
        last.value = last.value.slice(0, match.index);
        node.data = { ...node.data, hProperties: { id: match[1] } };
      }
    }
  };
}

export default function Article({ post, next, opening, closing, onBack }) {
  const book = books.find(book => book.slug === post.slug);
  const content = useMemo(() => (
    <ReactMarkdown remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: false }], headingIds]}
      rehypePlugins={[rehypeKatex]}>{post.markdown}</ReactMarkdown>
  ), [post]);
  const flow = useRef(null);
  const cover = useRef(null);
  const back = useRef(null);
  const touch = useRef(null);
  const wheel = useRef({});
  const [layout, setLayout] = useState({ pages: 1, columns: 1 });
  // Rotating a phone changes both the page count and the number of visible pages.
  const [progress, setProgress] = useState(0);
  const [turn, setTurn] = useState('');
  const { pages, columns } = layout;
  const page = Math.round(progress * pages);
  const first = Math.floor(Math.min(page, pages - 1) / columns) * columns;
  const last = Math.min(first + columns, pages);

  function measure() {
    const element = flow.current;
    if (!element?.clientWidth) return;
    const style = window.getComputedStyle(element);
    const columns = Number(style.columnCount) || 1;
    const gap = parseFloat(style.columnGap) || 0;
    // Each overflow column is one page, including the gap before it.
    const pages = Math.round((element.scrollWidth + gap) * columns / (element.clientWidth + gap));
    setLayout({ pages, columns });
  }

  function reveal(element) {
    if (!element || !flow.current.contains(element)) return;
    const bounds = flow.current.getBoundingClientRect();
    const gap = parseFloat(window.getComputedStyle(flow.current).columnGap) || 0;
    const offset = element.getBoundingClientRect().left - bounds.left;
    setProgress(Math.floor((offset + 1) / (bounds.width + gap)) * columns / pages);
  }

  useLayoutEffect(() => {
    measure();
    const observer = window.ResizeObserver && new window.ResizeObserver(measure);
    observer?.observe(flow.current);
    window.addEventListener('resize', measure);
    document.fonts?.ready.then(measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  useLayoutEffect(() => {
    if (!cover.current) return;
    const board = cover.current;
    const spread = board.parentElement;
    const { width, height } = closedBookSize();
    const x = width / board.offsetWidth;
    const y = height / board.offsetHeight;
    const dx = (spread.offsetWidth / 2 - board.offsetLeft - board.offsetWidth / 2) * x;
    const dy = (window.innerHeight - spread.offsetHeight) / 2 - spread.offsetTop
      + (spread.offsetHeight / 2 - board.offsetTop - board.offsetHeight / 2) * y;
    // Keep the cover lettering at the shelf's proportions as the spread unfolds.
    board.style.setProperty('--cover-stretch', y / x);
    spread.style.setProperty('--folded', `translate(${dx}px, ${dy}px) scale(${x}, ${y})`);
  }, [closing, opening]);

  useEffect(() => {
    const followHash = () => reveal(document.getElementById(decodeURIComponent(window.location.hash.slice(1))));
    followHash();
    window.addEventListener('hashchange', followHash);
    return () => window.removeEventListener('hashchange', followHash);
  }, [layout]);

  function flip(direction) {
    const target = first + direction * columns;
    if (target < 0 || target >= pages) return;
    if (window.location.hash) window.history.replaceState(window.history.state, '', post.path);
    setTurn(direction > 0 ? 'forward' : 'backward');
    setProgress(target / pages);
  }

  function scroll(event) {
    const { deltaX, deltaY, deltaMode, timeStamp } = event;
    if (event.ctrlKey || event.metaKey || event.shiftKey || Math.abs(deltaY) <= Math.abs(deltaX)) return;
    // A trackpad gesture can keep producing wheel events long after the page turns.
    const gesture = wheel.current;
    const direction = Math.sign(deltaY);
    if (direction !== gesture.direction || timeStamp - gesture.time > 180) {
      gesture.direction = direction;
      gesture.distance = 0;
      gesture.used = false;
    }
    gesture.time = timeStamp;
    if (gesture.used) return;
    const block = event.target.closest('table');
    if (block && (direction < 0 ? block.scrollTop > 0 : block.scrollTop + block.clientHeight < block.scrollHeight - 1)) {
      gesture.used = true;
      return;
    }
    const unit = deltaMode === 1 ? 20 : deltaMode === 2 ? window.innerHeight : 1;
    gesture.distance += Math.abs(deltaY) * unit;
    if (gesture.distance >= 56) {
      gesture.used = true;
      flip(direction);
    }
  }

  useEffect(() => {
    const keydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target.closest?.('table')) return;
      if (event.key === 'Escape') back.current.click();
      if (event.key === 'ArrowLeft') flip(-1);
      if (event.key === 'ArrowRight') flip(1);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [first, columns, pages]);

  return <main id={closing ? undefined : 'main'} inert={closing} onWheel={scroll}
    className={`article-view${closing ? ' closing' : opening ? ' unbinding' : ''}`}>
    <a className="back" ref={back} href={`/#${post.slug}`} onClick={event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      event.preventDefault();
      onBack();
    }}><Icon name="book" /> Back to library</a>
    <div className="spread"
      onTouchStart={event => { touch.current = event.touches.length === 1 && !event.target.closest('table') ? event.touches[0] : null; }}
      onTouchCancel={() => { touch.current = null; }}
      onTouchEnd={event => {
        if (!touch.current || window.visualViewport?.scale > 1 || window.getSelection()?.type === 'Range') return;
        const end = event.changedTouches[0];
        const dx = end.clientX - touch.current.clientX;
        const dy = end.clientY - touch.current.clientY;
        const distance = Math.abs(dy) > Math.abs(dx) ? dy : dx;
        if (Math.abs(distance) > 48) flip(distance < 0 ? 1 : -1);
        touch.current = null;
      }}>
      <div className="page-window">
        <article ref={flow} aria-label={post.title} className="page-flow" onLoadCapture={measure}
          style={{ '--spread': first / columns }} onFocus={event => reveal(event.target)}>
          <header className="article-header">
            <Icon name={book.icon} />
            <h1>{post.title}</h1>
            <p>Jacob · <time dateTime={post.date.slice(0, 10)}>{post.displayDate}</time> · {post.minutes} min read</p>
          </header>
          <div className="post-content">{content}</div>
          <aside className="next-article"><span>Next book</span><a href={next.path}>{next.title}</a></aside>
        </article>
      </div>
      {turn && !closing && <div key={first} className={`leaf ${turn}`} aria-hidden="true" />}
      {(opening || closing) && <div ref={cover} className="front-board" data-cloth={book.cloth} aria-hidden="true">
        <span className="volume"><BookCover book={book} title={post.title} /></span>
      </div>}
    </div>
    <div className="reader-controls">
      <button aria-label="Previous page" disabled={!first} onClick={() => flip(-1)}>← Prev</button>
      <span aria-live="polite">{first + 1}{last > first + 1 && `–${last}`} / {pages}</span>
      <button aria-label="Next page" disabled={last === pages} onClick={() => flip(1)}>Next →</button>
    </div>
  </main>;
}
