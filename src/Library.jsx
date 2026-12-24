import { useEffect, useLayoutEffect, useState } from 'react';
import { shelves, picks, headline } from './data';

export function Icon({ name }) {
  return <svg className="pixel-icon" aria-hidden="true"><use href={`/library/icons.svg#${name}`} /></svg>;
}

// Both halves of the animation meet at the same closed cover in the viewport.
export function closedBookSize() {
  const height = Math.min(window.innerHeight * .55, window.innerWidth * .95, 420);
  return { width: height * .72, height };
}

function moveBook(link) {
  const rect = link.getBoundingClientRect();
  const { width, height } = closedBookSize();
  return {
    '--zoom-x': width / link.querySelector('.cover').offsetWidth,
    '--zoom-y': height / rect.height,
    '--move-x': `${(window.innerWidth - width - rect.width) / 2 - rect.left}px`,
    '--move-y': `${(window.innerHeight - rect.height) / 2 - rect.top}px`,
  };
}

export default function Library({ onRead, returning, onReturned }) {
  const [preview, setPreview] = useState(null);
  const [opening, setOpening] = useState(null);

  useEffect(() => {
    const reset = () => { setOpening(null); setPreview(null); };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  useLayoutEffect(() => {
    if (!returning) return;
    // Let history restore its scroll position before locating the shelf.
    const frame = window.requestAnimationFrame(() => {
      const link = document.getElementById(returning.post.slug);
      if (returning.shelfY != null) window.scrollTo({ top: returning.shelfY, behavior: 'instant' });
      const rect = link.getBoundingClientRect();
      if (rect.top < 0 || rect.bottom > window.innerHeight) link.scrollIntoView({ block: 'center', behavior: 'instant' });
      setOpening({ slug: link.id, style: moveBook(link) });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [returning]);

  const show = (link, book) => {
    const { left, width, top, bottom } = link.getBoundingClientRect();
    const center = left + width / 2;
    const margin = Math.min(180, window.innerWidth / 2);
    const offset = Math.max(margin, Math.min(center, window.innerWidth - margin)) - center;
    setPreview({ book, offset, below: top < 260 && window.innerHeight - bottom > top });
  };

  const open = (event, book, fromShelf) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const touch = event.nativeEvent.pointerType === 'touch' || (event.detail && window.matchMedia('(hover: none)').matches);
    if (fromShelf && touch && preview?.book !== book) {
      event.preventDefault();
      show(event.currentTarget, book);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    event.preventDefault();
    if (opening) return;
    const link = document.getElementById(book.slug);
    setOpening({ slug: book.slug, style: moveBook(link) });
    setPreview(null);
  };

  return <section className={returning ? 'library returning' : 'library'} aria-labelledby="library-title"
    onKeyDown={event => { if (event.key === 'Escape') setPreview(null); }}
    onPointerDown={event => { if (!event.target.closest('.book')) setPreview(null); }}>
    <div className="room">
      <div className="window-sky twinkles" aria-hidden="true">
        <i /><i /><i /><i /><i /><i />
        <svg className="shooting-star" viewBox="0 0 28 11" preserveAspectRatio="none" shapeRendering="crispEdges">
          <path fill="#92bfff" opacity=".45" d="M14 4h3V3h3V2h3V1h4v1h-3v1h-3v1h-3v1h-4z" />
          <path fill="#c1eaff" d="M4 7h3V6h4V5h3V4h3v2h-3v1h-3v1H8v1H4z" />
          <path fill="#fff5c3" d="M2 5h2v2h2v2H4v2H2V9H0V7h2z" />
        </svg>
      </div>
      <div className="candlelight" aria-hidden="true"><i /><i /><i /><i /></div>
      <span className="lantern-light" aria-hidden="true" />
      <div className="sleeping-cat" aria-hidden="true" />
      <div className="intro">
        <h1 id="library-title">The Library</h1>
        <p>{headline}.</p>
      </div>
    </div>
    {shelves.map(([year, books], index) => <section key={year} className="bookshelf" aria-labelledby={`year-${year}`}>
      {index > 0 && index % 2 === 0 && <div className="candlelight" aria-hidden="true"><i /><i /><i /></div>}
      {index % 2 === 1 && <span className="lantern-light" aria-hidden="true" />}
      <h2 id={`year-${year}`}>{year}</h2>
      <div className={`volumes ${books.length <= 3 ? 'covers' : books.length <= 6 ? 'wide-covers' : ''}`}>
        {books.map(book => {
          const active = preview?.book === book && !opening;
          const selected = opening?.slug === book.slug;
          return <a key={book.slug} id={book.slug} href={book.path} aria-label={book.title}
            className={`book${active ? ' previewing' : ''}${selected ? ' opening' : ''}`}
            style={selected ? opening.style : undefined}
            onPointerEnter={event => { if (event.pointerType === 'mouse') show(event.currentTarget, book); }}
            onPointerLeave={event => { if (event.pointerType === 'mouse') setPreview(null); }}
            onFocus={event => { if (event.target.matches(':focus-visible')) show(event.currentTarget, book); }}
            onBlur={() => setPreview(null)} onClick={event => open(event, book, true)}
            aria-describedby={active ? 'book-preview' : undefined}>
            <span className="volume" aria-hidden="true" onAnimationEnd={selected ? event => {
              const link = event.currentTarget.parentElement;
              if (returning) {
                setOpening(null);
                onReturned();
                link.focus({ preventScroll: true });
              } else onRead(book, window.getComputedStyle(link).getPropertyValue('--cloth'));
            } : undefined}>
              <span className="spine"><Icon name={book.icon} /><span>{book.spine}</span></span>
              <span className="cover"><Icon name={book.icon} />{selected || books.length <= 3 ? book.title : book.spine}</span>
            </span>
            {active && <span role="tooltip" id="book-preview" className={preview.below ? 'below' : ''} style={{ '--offset': `${preview.offset}px` }}>
              <span>{book.category} · {book.minutes} min read</span>
              <strong>{book.title}</strong>
              {book.summary}
            </span>}
          </a>;
        })}
      </div>
    </section>)}
    <p className="shelf-hint">
      <span>Hover to preview · Click to read</span><span>Tap to preview · Tap again to read</span>
      {shelves[1] && <a href={`#year-${shelves[1][0]}`} aria-label="Scroll to older shelves" />}
      <svg className="steam" viewBox="0 0 20 24" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="100" d="M9 24v-2H8v-1H7v-3h1v-1h2v-1h2v-1h1v-3h-1v-1h-2v-1H8V9H7V6h1V5h2V4h1V1" />
        <path pathLength="100" d="M12 24v-2h1v-1h1v-1h1v-2h-1v-1h-1v-2h1v-1h2v-1h1v-3" />
      </svg>
    </p>
    <aside className="board" aria-labelledby="picks-title">
      <h2 id="picks-title"><Icon name="star" />My Picks</h2>
      {picks.map(book => <a className="note" key={book.slug} href={book.path} onClick={event => open(event, book, false)}>
        <Icon name={book.icon} />{book.title}
      </a>)}
    </aside>
    {opening && <div className="backdrop"><link rel="preload" as="image" href="/library/pages.webp" /></div>}
  </section>;
}
