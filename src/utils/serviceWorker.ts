// Service Worker 登録とWebフォント最適化

// Service Worker登録
export async function registerServiceWorker(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    console.log('Service Worker はサポートされていません');
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/'
    });

    console.log('Service Worker 登録成功:', registration.scope);

    // 更新チェック
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        console.log('Service Worker 更新中...');
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            console.log('新しいService Workerが利用可能です');
            // ユーザーに更新を通知（オプション）
            if (confirm('新しいバージョンが利用可能です。ページを更新しますか？')) {
              window.location.reload();
            }
          }
        });
      }
    });

    // アクティブなService Workerからのメッセージを受信
    navigator.serviceWorker.addEventListener('message', (event) => {
      console.log('Service Workerからのメッセージ:', event.data);
    });

    return true;
  } catch (error) {
    console.error('Service Worker 登録失敗:', error);
    return false;
  }
}

// Service Worker登録解除（開発時のみ）
export async function unregisterServiceWorker(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    const unregisterPromises = registrations.map(registration => registration.unregister());
    await Promise.all(unregisterPromises);
    console.log('Service Worker 登録解除完了');
    return true;
  } catch (error) {
    console.error('Service Worker 登録解除失敗:', error);
    return false;
  }
}

// Webフォント最適化
export class FontOptimizer {
  private static loadedFonts = new Set<string>();
  private static observer: FontFaceObserver | null = null;

  // 重要なフォントをプリロード
  static preloadCriticalFonts() {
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

  // フォントプリロード
  private static preloadFont(family: string, weight: string, display: string = 'swap') {
    const fontKey = `${family}-${weight}`;
    if (this.loadedFonts.has(fontKey)) return;

    // Google Fonts URL生成
    const googleFontsUrl = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&display=${display}`;
    
    // プリロードリンクを作成
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'style';
    link.href = googleFontsUrl;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);

    // 実際のスタイルシートも読み込み
    const styleLink = document.createElement('link');
    styleLink.rel = 'stylesheet';
    styleLink.href = googleFontsUrl;
    styleLink.media = 'print';
    styleLink.onload = () => {
      styleLink.media = 'all';
    };
    document.head.appendChild(styleLink);

    this.loadedFonts.add(fontKey);
    console.log(`フォントプリロード: ${family} ${weight}`);
  }

  // フォント読み込み完了を監視
  static async waitForFonts(timeout: number = 3000): Promise<void> {
    if (!('fonts' in document)) {
      console.log('Font Loading API はサポートされていません');
      return;
    }

    try {
      await Promise.race([
        document.fonts.ready,
        new Promise(resolve => setTimeout(resolve, timeout))
      ]);
      console.log('フォント読み込み完了');
    } catch (error) {
      console.error('フォント読み込みエラー:', error);
    }
  }

  // フォントフォールバック設定
  static setupFontFallbacks() {
    const style = document.createElement('style');
    style.textContent = `
      /* フォントフォールバック設定 */
      body {
        font-family: 'Noto Sans JP', 
                     -apple-system, 
                     BlinkMacSystemFont, 
                     'Segoe UI', 
                     'Hiragino Sans', 
                     'Hiragino Kaku Gothic ProN', 
                     'Yu Gothic', 
                     'Meiryo', 
                     sans-serif;
      }
      
      /* フォント読み込み中のスタイル調整 */
      .font-loading {
        visibility: hidden;
      }
      
      .font-loaded {
        visibility: visible;
      }
      
      /* フォント表示最適化 */
      @font-face {
        font-family: 'Noto Sans JP';
        font-display: swap;
      }
    `;
    document.head.appendChild(style);
  }
}

// 簡易的なFont Face Observer実装
class FontFaceObserver {
  private family: string;
  private descriptors: FontFaceDescriptors;

  constructor(family: string, descriptors: FontFaceDescriptors = {}) {
    this.family = family;
    this.descriptors = descriptors;
  }

  load(text: string = 'BESbswy', timeout: number = 3000): Promise<void> {
    return new Promise((resolve, reject) => {
      const testString = text;
      const testElement = document.createElement('div');
      
      testElement.style.cssText = `
        position: absolute;
        top: -9999px;
        left: -9999px;
        visibility: hidden;
        font-size: 100px;
        font-family: ${this.family}, monospace;
        font-weight: ${this.descriptors.weight || 'normal'};
        font-style: ${this.descriptors.style || 'normal'};
      `;
      
      testElement.textContent = testString;
      document.body.appendChild(testElement);
      
      const initialWidth = testElement.offsetWidth;
      
      const checkFont = () => {
        const currentWidth = testElement.offsetWidth;
        if (currentWidth !== initialWidth) {
          document.body.removeChild(testElement);
          resolve();
        }
      };
      
      const interval = setInterval(checkFont, 50);
      
      setTimeout(() => {
        clearInterval(interval);
        document.body.removeChild(testElement);
        reject(new Error('フォント読み込みタイムアウト'));
      }, timeout);
    });
  }
}

// ネットワーク状態監視
export class NetworkMonitor {
  private static listeners: Array<(online: boolean) => void> = [];
  private static isOnline = navigator.onLine;

  static init() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.notifyListeners(true);
      console.log('ネットワーク接続: オンライン');
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.notifyListeners(false);
      console.log('ネットワーク接続: オフライン');
    });
  }

  static addListener(callback: (online: boolean) => void) {
    this.listeners.push(callback);
  }

  static removeListener(callback: (online: boolean) => void) {
    const index = this.listeners.indexOf(callback);
    if (index > -1) {
      this.listeners.splice(index, 1);
    }
  }

  private static notifyListeners(online: boolean) {
    this.listeners.forEach(callback => callback(online));
  }

  static getNetworkStatus(): boolean {
    return this.isOnline;
  }

  // 接続品質を測定
  static async measureConnectionSpeed(): Promise<{ speed: number; quality: string }> {
    if (!this.isOnline) {
      return { speed: 0, quality: 'offline' };
    }

    try {
      const startTime = performance.now();
      const response = await fetch('/favicon.svg?t=' + Date.now(), { 
        cache: 'no-cache' 
      });
      const endTime = performance.now();
      
      if (response.ok) {
        const duration = endTime - startTime;
        const speed = 1000 / duration; // requests per second
        
        let quality = 'slow';
        if (speed > 10) quality = 'fast';
        else if (speed > 5) quality = 'medium';
        
        return { speed: Math.round(speed * 100) / 100, quality };
      }
    } catch (error) {
      console.error('接続速度測定エラー:', error);
    }
    
    return { speed: 0, quality: 'unknown' };
  }
}

// 初期化関数
export function initializeServiceWorkerAndOptimizations() {
  if (typeof window === 'undefined') return;

  // Service Worker登録
  registerServiceWorker();

  // フォント最適化
  FontOptimizer.preloadCriticalFonts();
  FontOptimizer.setupFontFallbacks();
  FontOptimizer.waitForFonts();

  // ネットワーク監視
  NetworkMonitor.init();

  // 開発環境での追加機能
  if (process.env.NODE_ENV === 'development') {
    // 接続速度を定期的に測定
    setInterval(async () => {
      const { speed, quality } = await NetworkMonitor.measureConnectionSpeed();
      console.log(`🌐 接続品質: ${quality} (${speed} req/s)`);
    }, 30000); // 30秒ごと
  }
}