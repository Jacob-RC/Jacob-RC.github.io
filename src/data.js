import { parseArticle } from './parseArticle';
const articles = import.meta.glob('../content/articles/*.md', { query: '?raw', import: 'default', eager: true });
export const origin = 'https://jacob-rc.github.io';
export const headline = 'Random thoughts, life lessons, and a smattering of high school ramblings';
export const description = 'Notes on business, computer science, and a growing interest in startups and philosophy.';
export const posts = Object.entries(articles).map(([filename, source]) => parseArticle(filename, source)).sort((a, b) => Date.parse(b.date) - Date.parse(a.date)).map(post => ({
  ...post,
  category: post.slug.includes('ctf') ? 'Computer science' : post.slug.includes('card-games') ? 'Business & games' : ['the-case-for-business-and-computer-science', 'jacobhottakes3', 'jacobhottakes4'].includes(post.slug) ? 'Business' : 'Learning & life',
  displayDate: new Date(`${post.date.slice(0, 10)}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
}));
export const homePaths = ['/', '/posts/', '/page/2/', '/posts/page/2/'];

const bindings = {
  'my-choice-to-gap': ['My Choice to Gap', 'rocket', 'I’m torn between startups and quant. Here’s why I’m taking a semester off to try working at a startup.'],
  'choosing-between-good-things': ['Good Things', 'tree', 'I spent years keeping my options open. Now I’m learning how to give up a good one.'],
  'pedestals': ['Pedestals', 'trophy', 'What I’ve missed by putting certain schools, people, and jobs on a pedestal.'],
  'the-case-for-business-and-computer-science': ['Business & CS', 'laptop', 'Why I’m drawn to both business and computer science, and what each can learn from the other.'],
  'tjctf24-crypto-writeups': ['TJCTF 2024', 'key', 'How I approached two cryptography challenges at TJCTF 2024, with code and lessons along the way.'],
  jacobhottakes4: ['DECA Classes', 'coin', 'My take on six classes that qualify for Newport DECA, from introductory marketing to business law.'],
  jacobhottakes3: ['School Business', 'bag', 'What four years of DECA, internships, and personal projects taught me about exploring business in high school.'],
  jacobhottakes2: ['College Counselors', 'cap', 'What can a private college counselor do for you, and is it worth the thousands they charge?'],
  jacobhottakes1: ['Summer Programs', 'sun', 'What goes on at summer college programs, how much prestige matters, and what you can do for less.'],
  'newportblakectf-writeups': ['Newport\u200bBlakeCTF', 'sword', 'A look behind the scenes at the challenges I wrote for our first cybersecurity competition.'],
  'wharton-global-youth-my-experience': ['Wharton Youth', 'globe', 'What I learned about data science and leading a team during a summer at Wharton.'],
  'ap-exams-a-memoir': ['AP Exams', 'pencil', 'Ten AP exams later, I still love the challenge. I’m less fond of how easily the stress takes over.'],
  'who-makes-money-in-card-games': ['Card Games', 'heart', 'A look at who makes money in card games, from players and collectors to local shops.'],
  'correlation-power-analysis-in-pico-ctf-2023': ['picoCTF 2023', 'bolt', 'My experience with a power analysis challenge at picoCTF 2023.'],
};

export const books = posts.map(({ slug, title, date, path, minutes, category, markdown }) => {
  const [spine, icon, summary] = bindings[slug] ?? [title, 'book', markdown.trim().split('\n')[0].slice(0, 140)];
  return { slug, title, year: date.slice(0, 4), path, minutes, category, spine, icon, summary };
});

export const shelves = [...Map.groupBy(books, book => book.year)];

export const picks = [
  'the-case-for-business-and-computer-science',
  'who-makes-money-in-card-games',
  'tjctf24-crypto-writeups',
].map(slug => books.find(book => book.slug === slug));
