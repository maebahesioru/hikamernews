// Cookie-based caching utility for articles

export interface CacheData<T> {
  data: T;
  timestamp: number;
  version: string;
}

// Cookie操作のユーティリティ関数（LocalStorageフォールバック付き）
export class CookieCache {
  private static readonly MAX_COOKIE_SIZE = 4000; // Cookieサイズ制限（約4KB）
  private static readonly CACHE_VERSION = '1.0.0';
  
  // Cookieに値を設定（サイズ超過時はLocalStorageを使用）
  static set<T>(key: string, data: T, maxAgeHours: number = 24): boolean {
    try {
      const cacheData: CacheData<T> = {
        data,
        timestamp: Date.now(),
        version: this.CACHE_VERSION
      };
      
      const serialized = JSON.stringify(cacheData);
      
      // サイズチェック
      if (serialized.length > this.MAX_COOKIE_SIZE) {
        console.warn(`Cache data too large for cookie: ${serialized.length} bytes, using localStorage instead`);
        return this.setToLocalStorage(key, cacheData, maxAgeHours);
      }
      
      const maxAge = maxAgeHours * 60 * 60 * 1000; // ミリ秒に変換
      const expires = new Date(Date.now() + maxAge).toUTCString();
      
      document.cookie = `${key}=${encodeURIComponent(serialized)}; expires=${expires}; path=/; SameSite=Strict`;
      return true;
    } catch (error) {
      console.error('Failed to set cookie cache:', error);
      // Cookieが失敗した場合はLocalStorageにフォールバック
      return this.setToLocalStorage(key, {
        data,
        timestamp: Date.now(),
        version: this.CACHE_VERSION
      }, maxAgeHours);
    }
  }
  
  // LocalStorageに保存
  private static setToLocalStorage<T>(key: string, cacheData: CacheData<T>, maxAgeHours: number): boolean {
    try {
      if (!window.localStorage) return false;
      
      const storageData = {
        ...cacheData,
        expiresAt: Date.now() + (maxAgeHours * 60 * 60 * 1000)
      };
      
      localStorage.setItem(`ls_${key}`, JSON.stringify(storageData));
      return true;
    } catch (error) {
      console.error('Failed to set localStorage cache:', error);
      return false;
    }
  }
  
  // Cookieから値を取得（LocalStorageフォールバック付き）
  static get<T>(key: string, maxAgeHours: number = 24): T | null {
    try {
      const cookies = document.cookie.split(';');
      const targetCookie = cookies.find(cookie => 
        cookie.trim().startsWith(`${key}=`)
      );
      
      if (!targetCookie) {
        // CookieにないのでLocalStorageを確認
        return this.getFromLocalStorage<T>(key, maxAgeHours);
      }
      
      const value = targetCookie.split('=')[1];
      if (!value) {
        return this.getFromLocalStorage<T>(key, maxAgeHours);
      }
      
      const cacheData: CacheData<T> = JSON.parse(decodeURIComponent(value));
      
      // バージョンチェック
      if (cacheData.version !== this.CACHE_VERSION) {
        this.remove(key);
        return this.getFromLocalStorage<T>(key, maxAgeHours);
      }
      
      // 有効期限チェック
      const maxAge = maxAgeHours * 60 * 60 * 1000;
      if (Date.now() - cacheData.timestamp > maxAge) {
        this.remove(key);
        return this.getFromLocalStorage<T>(key, maxAgeHours);
      }
      
      return cacheData.data;
    } catch (error) {
      console.error('Failed to get cookie cache:', error);
      this.remove(key); // 破損したキャッシュを削除
      return this.getFromLocalStorage<T>(key, maxAgeHours);
    }
  }
  
  // LocalStorageから取得
  private static getFromLocalStorage<T>(key: string, maxAgeHours: number): T | null {
    try {
      if (!window.localStorage) return null;
      
      const stored = localStorage.getItem(`ls_${key}`);
      if (!stored) return null;
      
      const storageData = JSON.parse(stored);
      
      // バージョンチェック
      if (storageData.version !== this.CACHE_VERSION) {
        localStorage.removeItem(`ls_${key}`);
        return null;
      }
      
      // 有効期限チェック
      if (Date.now() > storageData.expiresAt) {
        localStorage.removeItem(`ls_${key}`);
        return null;
      }
      
      return storageData.data;
    } catch (error) {
      console.error('Failed to get localStorage cache:', error);
      try {
        localStorage.removeItem(`ls_${key}`);
      } catch {}
      return null;
    }
  }
  
  // Cookieを削除（LocalStorageも含む）
  static remove(key: string): void {
    document.cookie = `${key}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
    
    // LocalStorageからも削除
    try {
      if (window.localStorage) {
        localStorage.removeItem(`ls_${key}`);
      }
    } catch (error) {
      console.error('Failed to remove localStorage cache:', error);
    }
  }
  
  // 全てのキャッシュをクリア（LocalStorageも含む）
  static clearAll(): void {
    // Cookieキャッシュをクリア
    const cookies = document.cookie.split(';');
    cookies.forEach(cookie => {
      const key = cookie.split('=')[0].trim();
      if (key.startsWith('cache_')) {
        this.remove(key);
      }
    });
    
    // LocalStorageキャッシュをクリア
    try {
      if (window.localStorage) {
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
          if (key.startsWith('ls_cache_')) {
            localStorage.removeItem(key);
          }
        });
      }
    } catch (error) {
      console.error('Failed to clear localStorage cache:', error);
    }
  }
  
  // キャッシュサイズを取得（デバッグ用）
  static getCacheSize(): number {
    return document.cookie.length;
  }
}

// 記事データ専用のキャッシュ管理
export class ArticleCache {
  private static readonly CACHE_KEY = 'cache_articles';
  private static readonly CACHE_HOURS = 6; // 6時間キャッシュ
  
  // 記事データをキャッシュに保存
  static setArticles(articles: any[]): boolean {
    // 記事データを軽量化（contentフィールドを除外してサイズを削減）
    const lightweightArticles = articles.map(article => ({
      id: article.id,
      title: article.title,
      date: article.date,
      author: article.author,
      category: article.category,
      tags: article.tags,
      excerpt: article.excerpt,
      slug: article.slug,
      thumbnail: article.thumbnail
    }));
    
    return CookieCache.set(this.CACHE_KEY, lightweightArticles, this.CACHE_HOURS);
  }
  
  // キャッシュから記事データを取得
  static getArticles(): any[] | null {
    return CookieCache.get(this.CACHE_KEY, this.CACHE_HOURS);
  }
  
  // 記事キャッシュをクリア
  static clearArticles(): void {
    CookieCache.remove(this.CACHE_KEY);
  }
}