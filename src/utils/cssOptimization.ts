// CSS最適化ユーティリティ

/**
 * クリティカルCSS管理クラス
 * Above-the-fold コンテンツに必要なCSSを優先的に読み込む
 */
export class CriticalCSSManager {
  private static criticalStyles: string[] = [];
  private static nonCriticalStyles: string[] = [];
  private static loadedStylesheets = new Set<string>();

  /**
   * クリティカルCSSをインライン化
   */
  static inlineCriticalCSS(): void {
    const criticalCSS = `
      /* クリティカルCSS - Above-the-fold */
      body {
        font-family: 'Noto Sans JP', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        margin: 0;
        padding: 0;
        line-height: 1.6;
        color: #333;
        background-color: #f8fafc;
      }
      
      /* ヘッダー */
      .header {
        background: white;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        position: sticky;
        top: 0;
        z-index: 50;
      }
      
      /* ナビゲーション */
      .nav {
        max-width: 1200px;
        margin: 0 auto;
        padding: 1rem;
        display: flex;
        align-items: center;
        justify-content: space-between;
      }
      
      /* ロゴ */
      .logo {
        font-size: 1.5rem;
        font-weight: 700;
        color: #1DA1F2;
        text-decoration: none;
      }
      
      /* メインコンテンツ */
      .main {
        max-width: 1200px;
        margin: 0 auto;
        padding: 2rem 1rem;
      }
      
      /* 記事カード（初期表示分のみ） */
      .article-card {
        background: white;
        border-radius: 0.5rem;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        overflow: hidden;
        transition: transform 0.2s ease;
      }
      
      .article-card:hover {
        transform: translateY(-2px);
      }
      
      /* 画像プレースホルダー */
      .image-placeholder {
        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
        background-size: 200% 100%;
        animation: loading 1.5s infinite;
      }
      
      @keyframes loading {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      
      /* レスポンシブ対応 */
      @media (max-width: 768px) {
        .main {
          padding: 1rem;
        }
        
        .nav {
          padding: 0.5rem 1rem;
        }
        
        .logo {
          font-size: 1.25rem;
        }
      }
    `;

    // クリティカルCSSをheadに挿入
    const styleElement = document.createElement('style');
    styleElement.textContent = criticalCSS;
    styleElement.setAttribute('data-critical', 'true');
    document.head.insertBefore(styleElement, document.head.firstChild);
  }

  /**
   * 非クリティカルCSSを遅延読み込み
   */
  static loadNonCriticalCSS(): void {
    const nonCriticalStyles = [
      // Tailwind CSSの非クリティカル部分
      '/src/index.css',
      // その他のスタイルシート
    ];

    nonCriticalStyles.forEach(href => {
      if (!this.loadedStylesheets.has(href)) {
        this.loadStylesheet(href);
        this.loadedStylesheets.add(href);
      }
    });
  }

  /**
   * スタイルシートを非同期で読み込み
   */
  private static loadStylesheet(href: string): void {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.media = 'print';
    link.onload = () => {
      link.media = 'all';
    };
    document.head.appendChild(link);
  }

  /**
   * 未使用CSSの検出と削除（開発環境用）
   */
  static analyzeUnusedCSS(): void {
    if (process.env.NODE_ENV !== 'development') return;

    const allStylesheets = Array.from(document.styleSheets);
    const usedSelectors = new Set<string>();
    const unusedSelectors: string[] = [];

    // DOM内で実際に使用されているセレクターを収集
    allStylesheets.forEach(stylesheet => {
      try {
        const rules = Array.from(stylesheet.cssRules || []);
        rules.forEach(rule => {
          if (rule instanceof CSSStyleRule) {
            const selector = rule.selectorText;
            try {
              if (document.querySelector(selector)) {
                usedSelectors.add(selector);
              } else {
                unusedSelectors.push(selector);
              }
            } catch (e) {
              // 無効なセレクターをスキップ
            }
          }
        });
      } catch (e) {
        // CORS制限などでアクセスできないスタイルシートをスキップ
      }
    });

    console.group('🎨 CSS使用状況分析');
    console.log(`✅ 使用中のセレクター: ${usedSelectors.size}個`);
    console.log(`❌ 未使用のセレクター: ${unusedSelectors.length}個`);
    
    if (unusedSelectors.length > 0) {
      console.log('未使用セレクター（一部）:', unusedSelectors.slice(0, 10));
    }
    console.groupEnd();
  }
}

/**
 * フォント最適化クラス
 */
export class FontOptimizer {
  private static loadedFonts = new Set<string>();
  private static fontLoadPromises = new Map<string, Promise<void>>();

  /**
   * 重要なフォントをプリロード
   */
  static preloadCriticalFonts(): void {
    const criticalFonts = [
      {
        family: 'Noto Sans JP',
        weight: '400',
        display: 'swap'
      },
      {
        family: 'Noto Sans JP',
        weight: '700',
        display: 'swap'
      }
    ];

    criticalFonts.forEach(font => {
      this.preloadFont(font.family, font.weight, font.display);
    });
  }

  /**
   * フォントをプリロード
   */
  private static preloadFont(family: string, weight: string, display: string): void {
    const fontKey = `${family}-${weight}`;
    
    if (this.loadedFonts.has(fontKey)) return;

    // Google Fonts CSS APIを使用してフォントを読み込み
    const googleFontsUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=${display}`;
    
    // スタイルシートとして読み込み
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = googleFontsUrl;
    link.crossOrigin = 'anonymous';
    
    // プリロードリンクも追加
    const preloadLink = document.createElement('link');
    preloadLink.rel = 'preload';
    preloadLink.as = 'style';
    preloadLink.href = googleFontsUrl;
    preloadLink.crossOrigin = 'anonymous';
    
    document.head.appendChild(preloadLink);
    document.head.appendChild(link);

    // フォント読み込み完了を監視
    const loadPromise = new Promise<void>((resolve, reject) => {
      link.onload = () => {
        this.loadedFonts.add(fontKey);
        if (process.env.NODE_ENV === 'development') {
          console.log(`✅ フォント読み込み完了: ${family} ${weight}`);
        }
        resolve();
      };
      
      link.onerror = () => {
        const error = new Error(`Font loading failed: ${family} ${weight}`);
        console.error(`❌ フォント読み込み失敗: ${family} ${weight}`, error);
        reject(error);
      };
      
      // タイムアウト設定（10秒）
      setTimeout(() => {
        if (!this.loadedFonts.has(fontKey)) {
          const error = new Error(`Font loading timeout: ${family} ${weight}`);
          console.error(`⏰ フォント読み込みタイムアウト: ${family} ${weight}`);
          reject(error);
        }
      }, 10000);
    });

    this.fontLoadPromises.set(fontKey, loadPromise);
  }

  /**
   * フォント読み込み完了を待機
   */
  static async waitForFonts(fonts: Array<{family: string, weight: string}>): Promise<void> {
    const promises = fonts.map(font => {
      const fontKey = `${font.family}-${font.weight}`;
      return this.fontLoadPromises.get(fontKey) || Promise.resolve();
    });

    await Promise.all(promises);
  }

  /**
   * フォント読み込み状況を監視
   */
  static monitorFontLoading(): void {
    if (process.env.NODE_ENV !== 'development') return;

    document.fonts.ready.then(() => {
      console.log('🔤 すべてのフォントが読み込み完了');
      
      // 読み込まれたフォントの一覧を表示
      const loadedFonts = Array.from(document.fonts.values())
        .map(font => `${font.family} ${font.weight}`);
      
      console.log('読み込み済みフォント:', loadedFonts);
    });
  }
}

/**
 * CSS最適化の初期化
 */
export function initializeCSSOptimizations(): void {
  // クリティカルCSSをインライン化
  CriticalCSSManager.inlineCriticalCSS();
  
  // 重要なフォントをプリロード
  FontOptimizer.preloadCriticalFonts();
  
  // DOMContentLoaded後に非クリティカルCSSを読み込み
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      CriticalCSSManager.loadNonCriticalCSS();
    });
  } else {
    CriticalCSSManager.loadNonCriticalCSS();
  }
  
  // 開発環境でのCSS分析
  if (process.env.NODE_ENV === 'development') {
    // ページ読み込み完了後にCSS分析を実行
    window.addEventListener('load', () => {
      setTimeout(() => {
        CriticalCSSManager.analyzeUnusedCSS();
        FontOptimizer.monitorFontLoading();
      }, 2000);
    });
  }
}

/**
 * 動的CSSローダー
 */
export class DynamicCSSLoader {
  private static loadedModules = new Set<string>();

  /**
   * ページ固有のCSSを動的に読み込み
   */
  static async loadPageCSS(pageName: string): Promise<void> {
    if (this.loadedModules.has(pageName)) return;

    try {
      // 将来的にページ固有のCSSが必要になった場合の実装例
      // 現在はTailwind CSSで全てのスタイルを管理しているため、
      // 特別なページ固有CSSは不要
      
      this.loadedModules.add(pageName);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`📄 ページCSS読み込み完了: ${pageName}`);
      }
    } catch (error) {
      console.error(`❌ ページCSS読み込み失敗: ${pageName}`, error);
    }
  }

  /**
   * コンポーネント固有のCSSを動的に読み込み
   */
  static async loadComponentCSS(componentName: string): Promise<void> {
    if (this.loadedModules.has(`component-${componentName}`)) return;

    try {
      // コンポーネント固有のCSSを読み込み（必要に応じて実装）
      this.loadedModules.add(`component-${componentName}`);
      
      if (process.env.NODE_ENV === 'development') {
        console.log(`🧩 コンポーネントCSS読み込み完了: ${componentName}`);
      }
    } catch (error) {
      console.error(`❌ コンポーネントCSS読み込み失敗: ${componentName}`, error);
    }
  }
}