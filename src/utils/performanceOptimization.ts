// パフォーマンス最適化ユーティリティ

// 1. 画像遅延読み込み（Intersection Observer）
export class LazyImageLoader {
  private static observer: IntersectionObserver | null = null;
  
  static init() {
    if (this.observer || typeof window === 'undefined') return;
    
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const img = entry.target as HTMLImageElement;
            const src = img.dataset.src;
            if (src) {
              img.src = src;
              img.removeAttribute('data-src');
              img.classList.remove('lazy-loading');
              img.classList.add('lazy-loaded');
              this.observer?.unobserve(img);
            }
          }
        });
      },
      {
        rootMargin: '50px 0px',
        threshold: 0.1
      }
    );
  }
  
  static observe(img: HTMLImageElement) {
    if (!this.observer) this.init();
    this.observer?.observe(img);
  }
  
  static disconnect() {
    this.observer?.disconnect();
    this.observer = null;
  }
}

// 2. リソースプリロード管理
export class ResourcePreloader {
  private static preloadedResources = new Set<string>();
  
  // 重要なリソースをプリロード
  static preloadCriticalResources() {
    const criticalResources = [
      '/logo.svg',
      '/favicon.svg',
      'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;700;900&display=swap'
    ];
    
    criticalResources.forEach(url => this.preload(url));
  }
  
  // 次のページのリソースをプリフェッチ
  static prefetchNextPageResources(articleSlugs: string[]) {
    // 最初の3記事のサムネイルをプリフェッチ
    articleSlugs.slice(0, 3).forEach(slug => {
      this.prefetch(`/article-thumbnail.svg`); // デフォルトサムネイル
    });
  }
  
  private static preload(url: string, as: string = 'image') {
    if (this.preloadedResources.has(url)) return;
    
    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = url;
    link.as = as;
    document.head.appendChild(link);
    
    this.preloadedResources.add(url);
  }
  
  private static prefetch(url: string) {
    if (this.preloadedResources.has(url)) return;
    
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = url;
    document.head.appendChild(link);
    
    this.preloadedResources.add(url);
  }
}

// 3. バンドル分析とコード分割
export class BundleOptimizer {
  // 動的インポートでコンポーネントを遅延読み込み
  static async loadComponent<T>(importFn: () => Promise<{ default: T }>): Promise<T> {
    try {
      const module = await importFn();
      return module.default;
    } catch (error) {
      console.error('コンポーネントの動的読み込みに失敗:', error);
      throw error;
    }
  }
  
  // 使用されていないCSSを検出（開発用）
  static analyzeUnusedCSS() {
    if (process.env.NODE_ENV !== 'development') return;
    
    const usedClasses = new Set<string>();
    const allElements = document.querySelectorAll('*');
    
    allElements.forEach(el => {
      el.classList.forEach(className => {
        usedClasses.add(className);
      });
    });
    
    console.log('使用中のCSSクラス数:', usedClasses.size);
    console.log('使用中のクラス:', Array.from(usedClasses).sort());
  }
}

// 4. ネットワーク最適化
export class NetworkOptimizer {
  private static requestCache = new Map<string, Promise<any>>();
  
  // リクエストの重複排除
  static async dedupedFetch<T>(url: string, options?: RequestInit): Promise<T> {
    const cacheKey = `${url}_${JSON.stringify(options || {})}`;
    
    if (this.requestCache.has(cacheKey)) {
      return this.requestCache.get(cacheKey)!;
    }
    
    const promise = fetch(url, options).then(res => res.json());
    this.requestCache.set(cacheKey, promise);
    
    // 5分後にキャッシュをクリア
    setTimeout(() => {
      this.requestCache.delete(cacheKey);
    }, 5 * 60 * 1000);
    
    return promise;
  }
  
  // Connection preconnect for external resources
  static preconnectToExternalDomains() {
    const domains = [
      'https://fonts.googleapis.com',
      'https://fonts.gstatic.com'
    ];
    
    domains.forEach(domain => {
      const link = document.createElement('link');
      link.rel = 'preconnect';
      link.href = domain;
      link.crossOrigin = 'anonymous';
      document.head.appendChild(link);
    });
  }
}

// 5. メモリ最適化
export class MemoryOptimizer {
  private static observers: IntersectionObserver[] = [];
  private static timers: NodeJS.Timeout[] = [];
  
  // メモリリークを防ぐためのクリーンアップ
  static cleanup() {
    // Intersection Observerをクリーンアップ
    this.observers.forEach(observer => observer.disconnect());
    this.observers = [];
    
    // タイマーをクリーンアップ
    this.timers.forEach(timer => clearTimeout(timer));
    this.timers = [];
    
    // 画像遅延読み込みをクリーンアップ
    LazyImageLoader.disconnect();
  }
  
  static addObserver(observer: IntersectionObserver) {
    this.observers.push(observer);
  }
  
  static addTimer(timer: NodeJS.Timeout) {
    this.timers.push(timer);
  }
  
  // メモリ使用量を監視（開発用）
  static monitorMemoryUsage() {
    if (process.env.NODE_ENV !== 'development' || !('memory' in performance)) return;
    
    const timer = setInterval(() => {
      const memory = (performance as any).memory;
      if (memory) {
        console.log('メモリ使用量:', {
          used: `${Math.round(memory.usedJSHeapSize / 1024 / 1024)}MB`,
          total: `${Math.round(memory.totalJSHeapSize / 1024 / 1024)}MB`,
          limit: `${Math.round(memory.jsHeapSizeLimit / 1024 / 1024)}MB`
        });
      }
    }, 10000); // 10秒ごと
    
    this.addTimer(timer);
  }
}

// 6. パフォーマンス測定
export class PerformanceMonitor {
  private static metrics = new Map<string, number[]>();
  
  static startMeasure(name: string): () => void {
    const startTime = performance.now();
    
    return () => {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      if (!this.metrics.has(name)) {
        this.metrics.set(name, []);
      }
      
      this.metrics.get(name)!.push(duration);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`⏱️ ${name}: ${Math.round(duration)}ms`);
      }
    };
  }
  
  static getAverageTime(name: string): number {
    const times = this.metrics.get(name) || [];
    if (times.length === 0) return 0;
    
    return times.reduce((sum, time) => sum + time, 0) / times.length;
  }
  
  static getAllMetrics() {
    const result: Record<string, { average: number; count: number; total: number }> = {};
    
    this.metrics.forEach((times, name) => {
      const total = times.reduce((sum, time) => sum + time, 0);
      result[name] = {
        average: Math.round(total / times.length),
        count: times.length,
        total: Math.round(total)
      };
    });
    
    return result;
  }
  
  // 画像読み込み時間を測定
  static measureImageLoad(imageName: string): void {
    const startTime = performance.now();
    
    // 画像読み込み完了時の処理をスケジュール
    requestAnimationFrame(() => {
      const endTime = performance.now();
      const duration = endTime - startTime;
      
      if (!this.metrics.has('image-load')) {
        this.metrics.set('image-load', []);
      }
      
      this.metrics.get('image-load')!.push(duration);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`📸 ${imageName}: ${Math.round(duration)}ms`);
      }
    });
  }
  
  // Core Web Vitals測定
  static measureCoreWebVitals() {
    if (typeof window === 'undefined') return;
    
    // LCP (Largest Contentful Paint)
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      console.log('🎯 LCP:', Math.round(lastEntry.startTime), 'ms');
    }).observe({ entryTypes: ['largest-contentful-paint'] });
    
    // FID (First Input Delay)
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry: any) => {
        console.log('⚡ FID:', Math.round(entry.processingStart - entry.startTime), 'ms');
      });
    }).observe({ entryTypes: ['first-input'] });
    
    // CLS (Cumulative Layout Shift)
    let clsValue = 0;
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      entries.forEach((entry: any) => {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      });
      console.log('📐 CLS:', clsValue.toFixed(4));
    }).observe({ entryTypes: ['layout-shift'] });
  }
}

// 7. 初期化関数
export function initializePerformanceOptimizations() {
  if (typeof window === 'undefined') return;
  
  // CSS最適化を初期化
  import('./cssOptimization').then(({ initializeCSSOptimizations }) => {
    initializeCSSOptimizations();
  }).catch(error => {
    console.error('CSS最適化初期化エラー:', error);
  });
  
  // API最適化を初期化
  import('./apiOptimization').then(({ initializeAPIOptimizations, DataPrefetcher }) => {
    initializeAPIOptimizations();
    DataPrefetcher.initializeIntelligentPrefetch();
  }).catch(error => {
    console.error('API最適化初期化エラー:', error);
  });
  
  // Service Worker とフォント最適化を初期化（本番環境のみ）
  if (import.meta.env.PROD) {
    import('./serviceWorker').then(({ initializeServiceWorkerAndOptimizations }) => {
      initializeServiceWorkerAndOptimizations();
    }).catch(error => {
      console.error('Service Worker初期化エラー:', error);
    });
  }
  
  // リソースプリロード
  ResourcePreloader.preloadCriticalResources();
  
  // 外部ドメインへのプリコネクト
  NetworkOptimizer.preconnectToExternalDomains();
  
  // 画像遅延読み込み初期化
  LazyImageLoader.init();
  
  // 開発環境でのパフォーマンス監視
  if (import.meta.env.DEV) {
    PerformanceMonitor.measureCoreWebVitals();
    MemoryOptimizer.monitorMemoryUsage();
    
    // 5秒後にCSS分析実行
    setTimeout(() => {
      BundleOptimizer.analyzeUnusedCSS();
    }, 5000);
  }
  
  // ページ離脱時のクリーンアップ
  window.addEventListener('beforeunload', () => {
    MemoryOptimizer.cleanup();
  });
}