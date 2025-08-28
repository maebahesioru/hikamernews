// フロントエンド用のキャッシュユーティリティ

interface CacheItem<T> {
  data: T;
  timestamp: number;
  ttl: number; // Time to live in milliseconds
}

class LocalCache {
  private cache = new Map<string, CacheItem<any>>();
  private readonly defaultTTL = 5 * 60 * 1000; // 5分

  set<T>(key: string, data: T, ttl?: number): void {
    const item: CacheItem<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.defaultTTL
    };
    this.cache.set(key, item);
  }

  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    if (!item) return null;

    const now = Date.now();
    if (now - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return null;
    }

    return item.data as T;
  }

  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;

    const now = Date.now();
    if (now - item.timestamp > item.ttl) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  delete(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  // 期限切れのアイテムを削除
  cleanup(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > item.ttl) {
        this.cache.delete(key);
      }
    }
  }

  // キャッシュサイズを取得
  size(): number {
    return this.cache.size;
  }
}

// シングルトンインスタンス
export const localCache = new LocalCache();

// 定期的なクリーンアップ（5分ごと）
if (typeof window !== 'undefined') {
  setInterval(() => {
    localCache.cleanup();
  }, 5 * 60 * 1000);
}

// キャッシュキー生成ヘルパー
export const cacheKeys = {
  articleRatings: (articleId: string) => `article_ratings_${articleId}`,
  userArticleRating: (articleId: string, userIp: string) => `user_article_rating_${articleId}_${userIp}`,
  commentRatings: (commentId: string) => `comment_ratings_${commentId}`,
  userCommentRating: (commentId: string, userIp: string) => `user_comment_rating_${commentId}_${userIp}`,
  comments: (articleId: string) => `comments_${articleId}`
};

// API呼び出しをキャッシュするヘルパー関数
export async function cachedFetch<T>(
  key: string,
  fetchFn: () => Promise<T>,
  ttl?: number
): Promise<T> {
  // キャッシュから取得を試行
  const cached = localCache.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  // キャッシュにない場合はAPIを呼び出し
  const data = await fetchFn();
  localCache.set(key, data, ttl);
  return data;
}

// 評価関連のキャッシュを無効化するヘルパー
export function invalidateRatingCache(articleId?: string, commentId?: string): void {
  if (articleId) {
    // 記事評価関連のキャッシュを削除
    const keys = Array.from(localCache['cache'].keys());
    keys.forEach(key => {
      if (key.includes(`article_ratings_${articleId}`) || 
          key.includes(`user_article_rating_${articleId}`)) {
        localCache.delete(key);
      }
    });
  }

  if (commentId) {
    // コメント評価関連のキャッシュを削除
    const keys = Array.from(localCache['cache'].keys());
    keys.forEach(key => {
      if (key.includes(`comment_ratings_${commentId}`) || 
          key.includes(`user_comment_rating_${commentId}`)) {
        localCache.delete(key);
      }
    });
  }
}