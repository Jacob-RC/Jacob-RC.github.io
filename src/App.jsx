import { useEffect, useState } from 'react';
import { posts, homePaths, headline, origin } from './data';
import Library, { Icon } from './Library';
import Article from './Article';
import Reveal from './Reveal';

function About() {
  return <main id="main" className="about-page">
    <div className="desk-lights candlelight" aria-hidden="true"><i /><i /><i /><i /></div>
    <Reveal as="section" className="about about-profile" id="about">
      <div className="about-copy">
        <div className="portrait">
          <div className="portrait-art">
            <img src="/library/portrait.webp" width="640" height="640" alt="Pixel portrait of Jacob in sunglasses with an orange cat on his shoulder" />
            <div className="twinkles" aria-hidden="true"><i /><i /><i /></div>
            <div className="candlelight" aria-hidden="true"><i /><i /></div>
          </div>
          <h1>Hi, I’m Jacob.</h1>
          <div className="hearts" aria-hidden="true">
            {[1, 2, 3, 4, 5].map(i => <Icon key={i} name="heart" />)}
          </div>
        </div>
        <div className="about-story">
          <h2><Icon name="book" />About me</h2>
          <p>A current Junior at the University of Michigan, lover of card games, philosophy, and collector of eclectic hobbies.</p>
          <h2><Icon name="star" />Side quests</h2>
          <ul className="about-hobbies">
            <li><Icon name="cards" />I wanted to be a professional Magic: the Gathering Player</li>
            <li><Icon name="candy" />Sold candy during middle school and had 2 employees working for me</li>
            <li><Icon name="blaster" />Bought and sold nerf blasters off craigslist to make side income</li>
            <li><Icon name="keyboard" />Built custom keyboards for my friends and family</li>
          </ul>
          <p>Lately, I’m getting more interested in startups and philosophy. This notebook is where I write through what I’m learning, and share my thoughts on life. Thanks for checking out my corner of the internet!</p>
        </div>
      </div>
    </Reveal>
    <a className="back" href="/"><Icon name="book" />Back to library</a>
  </main>;
}

export default function App({ path }) {
  const [route, setRoute] = useState({ path });
  const [returning, setReturning] = useState(null);
  const home = homePaths.includes(route.path);
  const about = ['/about/', '/about'].includes(route.path);
  const index = posts.findIndex(post => post.path === (returning?.post.path ?? route.path));
  const post = posts[index];

  useEffect(() => {
    const restore = () => {
      if (!homePaths.includes(window.location.pathname)) setReturning(null);
      setRoute({ path: window.location.pathname });
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  useEffect(() => {
    if (!home && !post) return;
    document.title = `${home ? headline : post.title} | Jacob’s notebook`;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.href = origin + route.path;
  }, [home, post, route.path]);

  const read = book => {
    window.history.pushState({ fromShelf: true, shelfY: window.scrollY }, '', book.path);
    setRoute({ path: book.path, opening: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  const back = () => {
    if (returning) return;
    const { fromShelf, shelfY } = window.history.state || {};
    setReturning({ post, shelfY });
    if (fromShelf) window.history.back();
    else {
      window.history.pushState(null, '', '/');
      setRoute({ path: '/' });
    }
  };

  return <>
    {post && <Article key={post.slug} post={post} next={posts[(index + 1) % posts.length]}
      opening={route.opening} closing={home} onBack={back} />}
    {(!post || home) && <div>
      <a className="skip" href="#main">Skip to content</a>
      <header className="header">
        <a className="wordmark" href="/" aria-label="Jacob’s Notebook, home"><Icon name="book" />Jacob’s Notebook</a>
        <nav aria-label="Main navigation">
          <a href="/" aria-current={home ? 'page' : undefined}>Library</a>
          <a href="/about/" aria-current={about ? 'page' : undefined}>About</a>
        </nav>
      </header>
      <div className={home ? 'home' : about ? 'profile-site' : 'site'}>
        {home ? <main id="main"><Library onRead={read} returning={returning} onReturned={() => setReturning(null)} /></main>
          : about ? <About /> : <main id="main" className="reading"><h1>This page got lost.</h1><p><a href="/">Head back to the notebook.</a></p></main>}
        <footer><a className="wordmark small" href="/">j<span>.</span></a><p>A little corner of the internet.<br /><span>Written by Jacob. Still figuring things out.</span><br /><a className="footer-email" href="mailto:chenjacob@outlook.com">chenjacob@outlook.com</a></p><a href="/">Back to the notebook</a></footer>
      </div>
    </div>}
  </>;
}
