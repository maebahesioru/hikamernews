// import matter from 'gray-matter'; // ブラウザ環境では使用不可のためコメントアウト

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
      
      // IDを生成（slugから数字部分を抽出、なければslugをそのまま使用）
      const idMatch = slug.match(/\d+/);
      const id = idMatch ? idMatch[0] : slug;
      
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

// 記事データをキャッシュ
let articlesCache: Article[] | null = null;

// 記事データを取得（キャッシュ機能付き）
const getArticlesData = async (): Promise<Article[]> => {
  if (articlesCache === null) {
    articlesCache = await loadArticles();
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

// キャッシュをクリアする関数（開発時やコンテンツ更新時に使用）
export const clearArticlesCache = (): void => {
  articlesCache = null;
};