// import matter from 'gray-matter'; // ブラウザ環境では使用不可のためコメントアウト
import { ArticleCache } from './cookieCache';

// 手動でfront matterを解析する関数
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

export interface Article {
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

// Markdownファイルを動的に読み込む
const loadArticles = async (): Promise<Article[]> => {
  // Viteのimport.meta.globを使用してMarkdownファイルを取得
  const modules = import.meta.glob('/src/data/articles/*.md', { query: '?raw', import: 'default' });
  const articles: Article[] = [];
  
  for (const [path, moduleLoader] of Object.entries(modules)) {
    try {
      const content = await moduleLoader() as string;
      const { data, content: markdownContent } = parseFrontMatter(content);
      
      // ファイル名からslugを生成
      const slug = path.split('/').pop()?.replace('.md', '') || '';
      
      // IDを生成（slugをそのまま使用してユニークにする）
      const id = slug;
      
      const article: Article = {
        id,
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
      console.error(`Error loading article from ${path}:`, error);
    }
  }
  
  return articles;
};

// 記事データをキャッシュ（メモリキャッシュ）
let articlesCache: Article[] | null = null;

// 記事データを取得（Cookie + メモリキャッシュ機能付き）
const getArticlesData = async (): Promise<Article[]> => {
  // メモリキャッシュをチェック
  if (articlesCache !== null) {
    return articlesCache;
  }
  
  // Cookieキャッシュをチェック
  const cachedArticles = ArticleCache.getArticles();
  if (cachedArticles) {
    console.log('記事データをCookieキャッシュから読み込みました');
    // Cookieキャッシュには軽量版のデータが保存されているため、
    // 必要に応じて完全なデータを非同期で読み込む
    articlesCache = cachedArticles as Article[];
    
    // バックグラウンドで最新データを取得してキャッシュを更新
    loadArticles().then(freshArticles => {
      articlesCache = freshArticles;
      ArticleCache.setArticles(freshArticles);
    }).catch(error => {
      console.error('バックグラウンド記事更新エラー:', error);
    });
    
    return articlesCache;
  }
  
  // キャッシュがない場合は新規読み込み
  console.log('記事データを新規読み込み中...');
  articlesCache = await loadArticles();
  
  // Cookieキャッシュに保存（失敗時はLocalStorageにフォールバック）
  const cacheSuccess = ArticleCache.setArticles(articlesCache);
  if (cacheSuccess) {
    console.log('記事データをキャッシュに保存しました');
  } else {
    console.warn('記事データのキャッシュ保存に失敗しました。次回読み込み時に再試行されます。');
  }
  
  return articlesCache;
};

// 記事一覧を取得
export const getArticles = async (): Promise<Article[]> => {
  const articles = await getArticlesData();
  return articles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

// 特定の記事を取得
export const getArticleBySlug = async (slug: string): Promise<Article | undefined> => {
  const articles = await getArticlesData();
  return articles.find(article => article.slug === slug);
};

// ページネーション用の記事取得
export const getArticlesByPage = async (page: number, perPage: number = 10): Promise<{ articles: Article[], totalPages: number }> => {
  const allArticles = await getArticles();
  const startIndex = (page - 1) * perPage;
  const endIndex = startIndex + perPage;
  const articles = allArticles.slice(startIndex, endIndex);
  const totalPages = Math.ceil(allArticles.length / perPage);
  
  return { articles, totalPages };
};

// 検索機能
export const searchArticles = async (query: string): Promise<Article[]> => {
  if (!query.trim()) return await getArticles();
  
  const articles = await getArticlesData();
  const lowercaseQuery = query.toLowerCase();
  return articles.filter(article => 
    article.title.toLowerCase().includes(lowercaseQuery) ||
    article.content.toLowerCase().includes(lowercaseQuery) ||
    article.excerpt.toLowerCase().includes(lowercaseQuery) ||
    article.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery))
  );
};



// 記事の完全なコンテンツを取得（Cookieキャッシュには保存されていない）
export const getArticleContent = async (slug: string): Promise<string> => {
  // メモリキャッシュから完全なデータを取得
  if (articlesCache) {
    const article = articlesCache.find(a => a.slug === slug);
    if (article && article.content) {
      return article.content;
    }
  }
  
  // 完全なデータを読み込み
  const freshArticles = await loadArticles();
  articlesCache = freshArticles;
  
  const article = freshArticles.find(a => a.slug === slug);
  return article?.content || '';
};