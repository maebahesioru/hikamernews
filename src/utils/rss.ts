import type { Article } from './articles';

export const generateRSSFeed = (articles: Article[]): string => {
  const siteUrl = 'https://hikamersnews.vercel.app';
  const siteTitle = 'ヒカマー新聞';
  const siteDescription = 'ヒカマー向けのネットニュース';
  const lastBuildDate = new Date().toUTCString();

  // 最新の10記事を取得
  const recentArticles = articles.slice(0, 10);

  const rssItems = recentArticles.map(article => {
    const articleUrl = `${siteUrl}/article/${article.slug}`;
    const pubDate = new Date(article.date).toUTCString();
    
    return `
    <item>
      <title><![CDATA[${article.title}]]></title>
      <link>${articleUrl}</link>
      <guid>${articleUrl}</guid>
      <description><![CDATA[${article.excerpt}]]></description>
      <pubDate>${pubDate}</pubDate>
      <author>${article.author}</author>
      <category>${article.category}</category>
    </item>`;
  }).join('');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${siteTitle}</title>
    <link>${siteUrl}</link>
    <description>${siteDescription}</description>
    <language>ja</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />${rssItems}
  </channel>
</rss>`;
};