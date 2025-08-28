import { VercelRequest, VercelResponse } from '@vercel/node';
import { readdir, readFile } from 'fs/promises';
import { join } from 'path';

// 記事データの型定義
interface Article {
  id: string;
  title: string;
  date: string;
  author: string;
  category: string;
  tags: string[];
  excerpt: string;
  content: string;
  slug: string;
  thumbnail?: string;
}

// Front matterを解析する関数
const parseFrontMatter = (content: string) => {
  const frontMatterRegex = /^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/;
  const match = content.match(frontMatterRegex);
  
  if (!match) {
    return { data: {}, content };
  }
  
  const [, frontMatter, markdownContent] = match;
  const data: Record<string, any> = {};
  
  // YAML風の解析（簡易版）
  frontMatter.split('\n').forEach(line => {
    const trimmedLine = line.trim();
    if (trimmedLine && !trimmedLine.startsWith('#')) {
      const colonIndex = trimmedLine.indexOf(':');
      if (colonIndex > 0) {
        const key = trimmedLine.substring(0, colonIndex).trim();
        let value = trimmedLine.substring(colonIndex + 1).trim();
        
        // 引用符を除去
        if ((value.startsWith('"') && value.endsWith('"')) || 
            (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        
        // 配列の処理
        if (value.startsWith('[') && value.endsWith(']')) {
          const arrayContent = value.slice(1, -1);
          data[key] = arrayContent.split(',').map(item => {
            let trimmed = item.trim();
            if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || 
                (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
              trimmed = trimmed.slice(1, -1);
            }
            return trimmed;
          }).filter(item => item.length > 0);
        } else {
          data[key] = value;
        }
      }
    }
  });
  
  return { data, content: markdownContent };
};

// 記事を読み込む関数
const loadArticles = async (): Promise<Article[]> => {
  const articles: Article[] = [];
  
  try {
    // 記事ディレクトリのパス
    const articlesDir = join(process.cwd(), 'src/data/articles');
    
    // ディレクトリ内のMarkdownファイルを取得
    const files = await readdir(articlesDir);
    const markdownFiles = files.filter(file => file.endsWith('.md'));
    
    for (const file of markdownFiles) {
      try {
        const filePath = join(articlesDir, file);
        const content = await readFile(filePath, 'utf-8');
        const { data, content: markdownContent } = parseFrontMatter(content);
        
        // ファイル名からslugを生成
        const slug = file.replace('.md', '');
        
        const article: Article = {
          id: slug,
          title: data.title || '',
          date: data.date || '',
          author: data.author || '',
          category: data.category || '',
          tags: data.tags || [],
          excerpt: data.excerpt || '',
          content: markdownContent,
          slug,
          thumbnail: data.thumbnail
        };
        
        articles.push(article);
      } catch (error) {
        console.error(`Error loading article from ${file}:`, error);
      }
    }
  } catch (error) {
    console.error('Error reading articles directory:', error);
  }
  
  return articles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

// RSSフィードを生成する関数
const generateRSSFeed = (articles: Article[]): string => {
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // CORS設定とキャッシュ設定
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600'); // 1時間キャッシュ
  
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  if (req.method !== 'GET') {
    res.setHeader('Allow', ['GET']);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    // 記事を読み込み
    const articles = await loadArticles();
    
    // RSSフィードを生成
    const rssContent = generateRSSFeed(articles);
    
    // XMLとして返す
    return res.status(200).send(rssContent);
    
  } catch (error) {
    console.error('RSS generation error:', error);
    
    // エラー時もXMLで返す
    const errorRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>ヒカマー新聞 - エラー</title>
    <link>https://hikamersnews.vercel.app</link>
    <description>RSSフィードの生成に失敗しました</description>
    <language>ja</language>
  </channel>
</rss>`;
    
    return res.status(500).send(errorRss);
  }
}