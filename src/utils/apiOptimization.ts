// API最適化ユーティリティ

/**
 * APIリクエスト最適化クラス
 */
export class APIOptimizer {
  private static requestCache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private static pendingRequests = new Map<string, Promise<any>>();
  private static requestQueue: Array<{ url: string; options: RequestInit; resolve: Function; reject: Function }> = [];
  private static isProcessingQueue = false;
  private static maxConcurrentRequests = 6;
  private static activeRequests = 0;

  /**
   * キャッシュ付きfetch
   */
  static async cachedFetch(url: string, options: RequestInit = {}, ttl: number = 300000): Promise<any> {
    const cacheKey = this.generateCacheKey(url, options);
    
    // キャッシュから取得を試行
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`📦 キャッシュヒット: ${url}`);
      }
      return cached;
    }

    // 重複リクエストの防止
    if (this.pendingRequests.has(cacheKey)) {
      if (process.env.NODE_ENV === 'development') {
        console.log(`⏳ 重複リクエスト待機: ${url}`);
      }
      return this.pendingRequests.get(cacheKey);
    }

    // リクエストを実行
    const requestPromise = this.executeRequest(url, options, ttl, cacheKey);
    this.pendingRequests.set(cacheKey, requestPromise);

    try {
      const result = await requestPromise;
      return result;
    } finally {
      this.pendingRequests.delete(cacheKey);
    }
  }

  /**
   * リクエストを実行
   */
  private static async executeRequest(url: string, options: RequestInit, ttl: number, cacheKey: string): Promise<any> {
    // 同時リクエスト数制限
    if (this.activeRequests >= this.maxConcurrentRequests) {
      await this.queueRequest(url, options);
    }

    this.activeRequests++;
    const startTime = performance.now();

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Cache-Control': 'max-age=300',
          ...options.headers
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // キャッシュに保存
      this.setCache(cacheKey, data, ttl);
      
      const endTime = performance.now();
      if (process.env.NODE_ENV === 'development') {
        console.log(`🌐 API取得完了: ${url} (${Math.round(endTime - startTime)}ms)`);
      }

      return data;
    } catch (error) {
      console.error(`❌ API取得失敗: ${url}`, error);
      throw error;
    } finally {
      this.activeRequests--;
      this.processQueue();
    }
  }

  /**
   * リクエストをキューに追加
   */
  private static queueRequest(url: string, options: RequestInit): Promise<void> {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({ url, options, resolve, reject });
    });
  }

  /**
   * キューを処理
   */
  private static processQueue(): void {
    if (this.isProcessingQueue || this.requestQueue.length === 0) return;
    if (this.activeRequests >= this.maxConcurrentRequests) return;

    this.isProcessingQueue = true;
    const { resolve } = this.requestQueue.shift()!;
    resolve();
    this.isProcessingQueue = false;
  }

  /**
   * キャッシュキーを生成
   */
  private static generateCacheKey(url: string, options: RequestInit): string {
    const method = options.method || 'GET';
    const body = options.body ? JSON.stringify(options.body) : '';
    return `${method}:${url}:${body}`;
  }

  /**
   * キャッシュから取得
   */
  private static getFromCache(key: string): any | null {
    const cached = this.requestCache.get(key);
    if (!cached) return null;

    const now = Date.now();
    if (now - cached.timestamp > cached.ttl) {
      this.requestCache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * キャッシュに保存
   */
  private static setCache(key: string, data: any, ttl: number): void {
    this.requestCache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });

    // キャッシュサイズ制限（最大100エントリ）
    if (this.requestCache.size > 100) {
      const oldestKey = this.requestCache.keys().next().value;
      this.requestCache.delete(oldestKey);
    }
  }

  /**
   * キャッシュをクリア
   */
  static clearCache(): void {
    this.requestCache.clear();
    if (process.env.NODE_ENV === 'development') {
      console.log('🗑️ APIキャッシュをクリアしました');
    }
  }

  /**
   * プリフェッチ（事前取得）
   */
  static async prefetch(urls: string[], options: RequestInit = {}): Promise<void> {
    const prefetchPromises = urls.map(url => 
      this.cachedFetch(url, { ...options, priority: 'low' as any })
        .catch(error => {
          console.warn(`⚠️ プリフェッチ失敗: ${url}`, error);
        })
    );

    await Promise.allSettled(prefetchPromises);
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`🔮 プリフェッチ完了: ${urls.length}件`);
    }
  }
}

/**
 * GraphQL最適化クラス
 */
export class GraphQLOptimizer {
  private static queryCache = new Map<string, any>();
  private static batchedQueries: Array<{ query: string; variables: any; resolve: Function; reject: Function }> = [];
  private static batchTimeout: NodeJS.Timeout | null = null;

  /**
   * GraphQLクエリの最適化実行
   */
  static async optimizedQuery(query: string, variables: any = {}): Promise<any> {
    const queryKey = this.generateQueryKey(query, variables);
    
    // キャッシュから取得を試行
    if (this.queryCache.has(queryKey)) {
      return this.queryCache.get(queryKey);
    }

    // バッチ処理に追加
    return new Promise((resolve, reject) => {
      this.batchedQueries.push({ query, variables, resolve, reject });
      this.scheduleBatch();
    });
  }

  /**
   * バッチ処理をスケジュール
   */
  private static scheduleBatch(): void {
    if (this.batchTimeout) return;

    this.batchTimeout = setTimeout(() => {
      this.executeBatch();
      this.batchTimeout = null;
    }, 10); // 10ms後にバッチ実行
  }

  /**
   * バッチ処理を実行
   */
  private static async executeBatch(): Promise<void> {
    if (this.batchedQueries.length === 0) return;

    const queries = [...this.batchedQueries];
    this.batchedQueries.length = 0;

    try {
      // 複数のクエリを一度に実行（実際のGraphQLエンドポイントに応じて実装）
      const results = await Promise.all(
        queries.map(({ query, variables }) => 
          this.executeQuery(query, variables)
        )
      );

      // 結果を各Promiseに返す
      queries.forEach(({ resolve }, index) => {
        resolve(results[index]);
      });
    } catch (error) {
      // エラーを各Promiseに返す
      queries.forEach(({ reject }) => {
        reject(error);
      });
    }
  }

  /**
   * 単一クエリを実行
   */
  private static async executeQuery(query: string, variables: any): Promise<any> {
    // 実際のGraphQLエンドポイントへのリクエスト
    // この例では模擬実装
    const response = await fetch('/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables })
    });

    const result = await response.json();
    
    // キャッシュに保存
    const queryKey = this.generateQueryKey(query, variables);
    this.queryCache.set(queryKey, result);

    return result;
  }

  /**
   * クエリキーを生成
   */
  private static generateQueryKey(query: string, variables: any): string {
    return `${query}:${JSON.stringify(variables)}`;
  }
}

/**
 * WebSocket最適化クラス
 */
export class WebSocketOptimizer {
  private static connections = new Map<string, WebSocket>();
  private static messageQueue = new Map<string, any[]>();
  private static reconnectAttempts = new Map<string, number>();
  private static maxReconnectAttempts = 5;

  /**
   * 最適化されたWebSocket接続
   */
  static connect(url: string, protocols?: string[]): Promise<WebSocket> {
    return new Promise((resolve, reject) => {
      // 既存の接続を再利用
      const existing = this.connections.get(url);
      if (existing && existing.readyState === WebSocket.OPEN) {
        resolve(existing);
        return;
      }

      const ws = new WebSocket(url, protocols);
      
      ws.onopen = () => {
        this.connections.set(url, ws);
        this.reconnectAttempts.set(url, 0);
        
        // キューに溜まったメッセージを送信
        const queue = this.messageQueue.get(url) || [];
        queue.forEach(message => ws.send(JSON.stringify(message)));
        this.messageQueue.set(url, []);
        
        resolve(ws);
      };

      ws.onerror = (error) => {
        reject(error);
      };

      ws.onclose = () => {
        this.connections.delete(url);
        this.attemptReconnect(url, protocols);
      };
    });
  }

  /**
   * 再接続を試行
   */
  private static attemptReconnect(url: string, protocols?: string[]): void {
    const attempts = this.reconnectAttempts.get(url) || 0;
    
    if (attempts >= this.maxReconnectAttempts) {
      console.error(`❌ WebSocket再接続上限に達しました: ${url}`);
      return;
    }

    const delay = Math.pow(2, attempts) * 1000; // 指数バックオフ
    
    setTimeout(() => {
      this.reconnectAttempts.set(url, attempts + 1);
      this.connect(url, protocols).catch(error => {
        console.error(`❌ WebSocket再接続失敗: ${url}`, error);
      });
    }, delay);
  }

  /**
   * メッセージを送信（接続が切れている場合はキューに保存）
   */
  static sendMessage(url: string, message: any): void {
    const ws = this.connections.get(url);
    
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    } else {
      // キューに保存
      const queue = this.messageQueue.get(url) || [];
      queue.push(message);
      this.messageQueue.set(url, queue);
    }
  }

  /**
   * 接続を閉じる
   */
  static disconnect(url: string): void {
    const ws = this.connections.get(url);
    if (ws) {
      ws.close();
      this.connections.delete(url);
    }
  }
}

/**
 * API最適化の初期化
 */
export function initializeAPIOptimizations(): void {
  // リクエストインターセプターの設定
  const originalFetch = window.fetch;
  
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    
    // 外部APIの場合のみ最適化されたfetchを使用
    // 内部リソース（相対パス、同一オリジン、Viteの開発サーバーリソース）は除外
    if (url.startsWith('http') && 
        !url.includes(window.location.origin) && 
        !url.includes('localhost') &&
        !url.startsWith('/') &&
        !url.includes('/@') && // Viteの内部リソース
        url.includes('/api/')) { // 実際のAPIエンドポイントのみ
      return APIOptimizer.cachedFetch(url, init);
    }
    
    // 内部リソースや開発サーバーのリソースは通常のfetchを使用
    return originalFetch(input, init);
  };

  // ページ離脱時のクリーンアップ
  window.addEventListener('beforeunload', () => {
    // WebSocket接続を閉じる
    WebSocketOptimizer.disconnect('*');
  });

  if (process.env.NODE_ENV === 'development') {
    console.log('🔧 API最適化が初期化されました');
  }
}

/**
 * データプリフェッチャー
 */
export class DataPrefetcher {
  private static prefetchedData = new Map<string, any>();
  private static prefetchQueue: string[] = [];

  /**
   * ページデータをプリフェッチ
   */
  static async prefetchPageData(route: string): Promise<void> {
    if (this.prefetchedData.has(route)) return;

    try {
      // 実際のAPIエンドポイントが存在する場合のみプリフェッチ
      // 現在はローカルファイルベースなので、プリフェッチは無効化
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔮 ページデータプリフェッチ（スキップ）: ${route} - ローカルファイルベース`);
      }
      return;
      
      // 将来的にAPIエンドポイントが実装された場合のコード例
      /*
      let data;
      
      switch (route) {
        case '/':
          data = await APIOptimizer.cachedFetch('/api/articles?limit=10');
          break;
        case '/article':
          data = await APIOptimizer.cachedFetch('/api/articles/popular');
          break;
        default:
          return;
      }
      
      this.prefetchedData.set(route, data);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`🔮 ページデータプリフェッチ完了: ${route}`);
      }
      */
    } catch (error) {
      console.warn(`⚠️ ページデータプリフェッチ失敗: ${route}`, error);
    }
  }

  /**
   * プリフェッチされたデータを取得
   */
  static getPrefetchedData(route: string): any | null {
    return this.prefetchedData.get(route) || null;
  }

  /**
   * ユーザーの行動に基づいてプリフェッチ
   */
  static initializeIntelligentPrefetch(): void {
    // リンクにホバーした時にプリフェッチ
    document.addEventListener('mouseover', (event) => {
      const target = event.target as HTMLElement;
      const link = target.closest('a[href]') as HTMLAnchorElement;
      
      if (link && link.href.includes(window.location.origin)) {
        const route = new URL(link.href).pathname;
        this.prefetchPageData(route);
      }
    });

    // Intersection Observerでビューポート内のリンクをプリフェッチ
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const link = entry.target as HTMLAnchorElement;
          const route = new URL(link.href).pathname;
          this.prefetchPageData(route);
        }
      });
    }, { rootMargin: '100px' });

    // ページ内のリンクを監視
    const links = document.querySelectorAll('a[href]');
    links.forEach(link => observer.observe(link));
  }
}