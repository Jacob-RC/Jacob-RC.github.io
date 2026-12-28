import { parseArticle } from './parseArticle';
const articles = import.meta.glob('../content/articles/*.md', { query: '?raw', import: 'default', eager: true });
export const origin = 'https://jacob-rc.github.io';
export const headline = 'Writings';
export const description = "Writing forces me to take the disconnected concepts in my head and represent and connect them in coherent words. This blog is a way for me to share some of the recent thoughts that have been floating around in my noggin and articulate them. I hope you'll enjoy reading as much as I enjoy writing";
export const posts = Object.entries(articles).map(([filename, source]) => parseArticle(filename, source)).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).map(post => ({
  ...post,
  category: post.slug.includes('ctf') ? 'Computer science' : post.slug.includes('card-games') ? 'Business & games' : ['the-case-for-business-and-computer-science', 'jacobhottakes3', 'jacobhottakes4'].includes(post.slug) ? 'Business' : 'Learning & life',
  displayDate: new Date(`${post.date.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
}));
export const homePaths = ['/', '/posts/', '/page/2/', '/posts/page/2/'];

const bindings = {
  'my-choice-to-gap': ['My Choice to Gap', 'rocket'],
  'choosing-between-good-things': ['Good Things', 'tree'],
  'pedestals': ['Pedestals', 'trophy'],
  'the-case-for-business-and-computer-science': ['Business & CS', 'laptop'],
  'tjctf24-crypto-writeups': ['TJCTF 2024', 'key'],
  jacobhottakes4: ['DECA Classes', 'coin'],
  jacobhottakes3: ['School Business', 'bag'],
  jacobhottakes2: ['College Counselors', 'cap'],
  jacobhottakes1: ['Summer Programs', 'sun'],
  'newportblakectf-writeups': ['Newport\u200bBlakeCTF', 'sword'],
  'wharton-global-youth-my-experience': ['Wharton Youth', 'globe'],
  'ap-exams-a-memoir': ['AP Exams', 'pencil'],
  'who-makes-money-in-card-games': ['Card Games', 'heart'],
  'correlation-power-analysis-in-pico-ctf-2023': ['picoCTF 2023', 'bolt'],
};

const cloths = ['scarlet', 'tangerine', 'gold', 'wine', 'apricot', 'persimmon'];
export const books = posts.map(({ slug, title, date, path, minutes, category, description }, index) => {
  const [spine, icon] = bindings[slug] ?? [title, 'book'];
  const cloth = cloths[index % cloths.length];
  return { slug, title, year: date.slice(0, 4), path, minutes, category, spine, icon, cloth, summary: description };
});

const years = new Set(books.map(book => book.year));
export const shelves = Array.from(years, year => [year, books.filter(book => book.year === year)]);

export const picks = [
  'the-case-for-business-and-computer-science',
  'who-makes-money-in-card-games',
  'tjctf24-crypto-writeups',
].map(slug => books.find(book => book.slug === slug));
