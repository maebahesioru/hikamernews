// Service Worker for HikamerNews
// オフラインキャッシュとリソースプリキャッシュを提供

const CACHE_NAME = 'hikamernews-v2';
const STATIC_CACHE_NAME = 'hikamernews-static-v2';
const DYNAMIC_CACHE_NAME = 'hikamernews-dynamic-v2';

// プリキャッシュするリソース
const STATIC_ASSETS = [
  '/',
  '/favicon.svg',
  '/logo.svg',
  '/article-thumbnail.svg',
  // フォント（Google Fonts）
  'https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@300;400;500;700;900&display=swap'
];

// キャッシュ戦略の設定
const CACHE_STRATEGIES = {
  // 静的アセット: Cache First
  static: {
    pattern: /\.(js|css|woff2?|svg|png|jpg|jpeg|gif|ico)$/,
    strategy: 'networkFirst',
    maxAge: 60 * 60 * 1000 // 1時間
  },
  // API: Network First with Cache Fallback
  api: {
    pattern: /\/api\//,
    strategy: 'networkFirst',
    maxAge: 5 * 60 * 1000 // 5分
  },
  // HTML: Network First
  html: {
    pattern: /\.html$|\/$|^\/article\//,
    strategy: 'networkFirst',
    maxAge: 60 * 60 * 1000 // 1時間
  }
};

// Service Worker インストール
self.addEventListener('install', (event) => {
  console.log('Service Worker: インストール中...');
  
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME)
      .then((cache) => {
        console.log('Service Worker: 静的アセットをプリキャッシュ中...');
        return cache.addAll(STATIC_ASSETS);
      })
      .then(() => {
        console.log('Service Worker: プリキャッシュ完了');
        // 新しいService Workerを即座にアクティブ化
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('Service Worker: プリキャッシュエラー:', error);
      })
  );
});

// Service Worker アクティベーション
self.addEventListener('activate', (event) => {
  console.log('Service Worker: アクティベーション中...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            // 古いキャッシュを削除
            if (cacheName !== STATIC_CACHE_NAME && 
                cacheName !== DYNAMIC_CACHE_NAME &&
                cacheName.startsWith('hikamernews-')) {
              console.log('Service Worker: 古いキャッシュを削除:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('Service Worker: アクティベーション完了');
        // 既存のクライアントを即座に制御
        return self.clients.claim();
      })
  );
});

// フェッチイベント（リクエストインターセプト）
self.addEventListener('fetch', (event) => {
  // GET リクエストのみ処理
  if (event.request.method !== 'GET') {
    return;
  }
  
  const url = new URL(event.request.url);
  
  // Vercelスクリプトは処理しない（開発環境では利用できないため）
  if (url.pathname.startsWith('/_vercel/')) {
    return;
  }
  
  // 外部ドメインは処理しない（Google Fonts除く）
  if (url.origin !== location.origin && 
      !url.hostname.includes('fonts.googleapis.com') &&
      !url.hostname.includes('fonts.gstatic.com')) {
    return;
  }
  
  event.respondWith(handleRequest(event.request));
});

// リクエスト処理の振り分け
async function handleRequest(request) {
  const url = new URL(request.url);
  
  // Google Fonts CSS リクエストの特別処理
  if (url.hostname.includes('fonts.googleapis.com')) {
    return handleFontRequest(request);
  }
  
  // 静的アセット
  if (CACHE_STRATEGIES.static.pattern.test(url.pathname)) {
    return cacheFirst(request, STATIC_CACHE_NAME, CACHE_STRATEGIES.static.maxAge);
  }
  
  // API リクエスト
  if (CACHE_STRATEGIES.api.pattern.test(url.pathname)) {
    return networkFirst(request, DYNAMIC_CACHE_NAME, CACHE_STRATEGIES.api.maxAge);
  }
  
  // HTML ページ
  if (CACHE_STRATEGIES.html.pattern.test(url.pathname) || url.pathname === '/') {
    return networkFirst(request, DYNAMIC_CACHE_NAME, CACHE_STRATEGIES.html.maxAge);
  }
  
  // その他のリクエスト
  return networkFirst(request, DYNAMIC_CACHE_NAME, 60 * 60 * 1000);
}

// Google Fonts リクエストの処理
async function handleFontRequest(request) {
  try {
    // ネットワークから直接取得を試行
    const networkResponse = await fetch(request, {
      mode: 'cors',
      credentials: 'omit'
    });
    
    if (networkResponse.ok) {
      // 成功した場合はキャッシュに保存
      const cache = await caches.open('fonts-cache');
      cache.put(request, networkResponse.clone());
      return networkResponse;
    }
    
    throw new Error(`Font request failed: ${networkResponse.status}`);
  } catch (error) {
    console.log('Service Worker: フォント読み込みエラー、キャッシュを確認:', error.message);
    
    // キャッシュから取得を試行
    const cache = await caches.open('fonts-cache');
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      // console.log('Service Worker: キャッシュからフォント取得:', request.url);
      return cachedResponse;
    }
    
    // フォールバック: 基本的なCSS応答を返す
    return new Response(
      `/* Fallback font CSS */
      @font-face {
        font-family: 'Noto Sans JP';
        font-style: normal;
        font-weight: 400;
        src: local('Noto Sans CJK JP'), local('NotoSansCJKjp-Regular');
      }`,
      {
        status: 200,
        headers: {
          'Content-Type': 'text/css',
          'Cache-Control': 'public, max-age=86400'
        }
      }
    );
  }
}

// Cache First 戦略
async function cacheFirst(request, cacheName, maxAge) {
  try {
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      // キャッシュの有効期限をチェック
      const cachedTime = cachedResponse.headers.get('sw-cached-time');
      if (cachedTime && Date.now() - parseInt(cachedTime) < maxAge) {
        // console.log('Service Worker: キャッシュヒット (Cache First):', request.url);
        return cachedResponse;
      }
    }
    
    // ネットワークから取得
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // レスポンスをクローンしてキャッシュに保存
      const responseToCache = networkResponse.clone();
      const headers = new Headers(responseToCache.headers);
      headers.set('sw-cached-time', Date.now().toString());
      
      const cachedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers
      });
      
      cache.put(request, cachedResponse);
      // console.log('Service Worker: ネットワークから取得してキャッシュ:', request.url);
    }
    
    return networkResponse;
  } catch (error) {
    console.error('Service Worker: Cache First エラー:', error);
    // キャッシュがあれば返す（期限切れでも）
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    if (cachedResponse) {
      // console.log('Service Worker: オフライン時キャッシュ使用:', request.url);
      return cachedResponse;
    }
    // エラーを再スローする代わりに、ネットワークエラーの場合は通常のfetchを試行
    try {
      return await fetch(request);
    } catch (fetchError) {
      console.error('Service Worker: 最終的なフェッチも失敗:', fetchError);
      throw fetchError;
    }
  }
}

// Network First 戦略
async function networkFirst(request, cacheName, maxAge) {
  try {
    // まずネットワークを試行
    const networkResponse = await fetch(request);
    
    if (networkResponse.ok) {
      // レスポンスをクローンしてキャッシュに保存
      const cache = await caches.open(cacheName);
      const responseToCache = networkResponse.clone();
      const headers = new Headers(responseToCache.headers);
      headers.set('sw-cached-time', Date.now().toString());
      
      const cachedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers
      });
      
      cache.put(request, cachedResponse);
      // console.log('Service Worker: ネットワークから取得してキャッシュ:', request.url);
    }
    
    return networkResponse;
  } catch (error) {
    console.log('Service Worker: ネットワークエラー、キャッシュを確認:', error.message);
    
    // ネットワークエラー時はキャッシュから取得
    const cache = await caches.open(cacheName);
    const cachedResponse = await cache.match(request);
    
    if (cachedResponse) {
      // キャッシュの有効期限をチェック（オフライン時は無視）
      const cachedTime = cachedResponse.headers.get('sw-cached-time');
      if (!cachedTime || Date.now() - parseInt(cachedTime) < maxAge * 2) { // オフライン時は2倍の期限
        // console.log('Service Worker: キャッシュから取得 (Network First):', request.url);
        return cachedResponse;
      }
    }
    
    // オフラインページを返す（HTMLリクエストの場合）
    if (request.headers.get('accept')?.includes('text/html')) {
      return new Response(
        `<!DOCTYPE html>
        <html>
        <head>
          <title>オフライン - ヒカマー新聞</title>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
                   text-align: center; padding: 50px; background: #f9fafb; }
            .container { max-width: 500px; margin: 0 auto; }
            h1 { color: #1DA1F2; margin-bottom: 20px; }
            p { color: #657786; line-height: 1.6; }
            button { background: #1DA1F2; color: white; border: none; padding: 12px 24px; 
                     border-radius: 8px; cursor: pointer; margin-top: 20px; }
            button:hover { background: #0d8bd9; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>📱 オフラインです</h1>
            <p>インターネット接続を確認してください。<br>
               キャッシュされたコンテンツは引き続き利用できます。</p>
            <button onclick="location.reload()">再試行</button>
          </div>
        </body>
        </html>`,
        {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        }
      );
    }
    
    throw error;
  }
}

// バックグラウンド同期（将来の拡張用）
self.addEventListener('sync', (event) => {
  console.log('Service Worker: バックグラウンド同期:', event.tag);
  
  if (event.tag === 'background-sync') {
    event.waitUntil(doBackgroundSync());
  }
});

async function doBackgroundSync() {
  try {
    // バックグラウンドでキャッシュを更新
    console.log('Service Worker: バックグラウンド同期実行中...');
    
    // 重要なリソースを更新
    const cache = await caches.open(STATIC_CACHE_NAME);
    await cache.addAll(STATIC_ASSETS);
    
    console.log('Service Worker: バックグラウンド同期完了');
  } catch (error) {
    console.error('Service Worker: バックグラウンド同期エラー:', error);
  }
}

// プッシュ通知（将来の拡張用）
self.addEventListener('push', (event) => {
  console.log('Service Worker: プッシュ通知受信:', event.data?.text());
  
  const options = {
    body: event.data?.text() || '新しい記事が公開されました',
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    tag: 'hikamernews-notification',
    requireInteraction: false,
    actions: [
      {
        action: 'open',
        title: '記事を読む'
      },
      {
        action: 'close',
        title: '閉じる'
      }
    ]
  };
  
  event.waitUntil(
    self.registration.showNotification('ヒカマー新聞', options)
  );
});

// 通知クリック処理
self.addEventListener('notificationclick', (event) => {
  console.log('Service Worker: 通知クリック:', event.action);
  
  event.notification.close();
  
  if (event.action === 'open') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// エラーハンドリング
self.addEventListener('error', (event) => {
  console.error('Service Worker: エラー:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('Service Worker: 未処理のPromise拒否:', event.reason);
});

console.log('Service Worker: 初期化完了');