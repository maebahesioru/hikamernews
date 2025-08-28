// 画像プリロード用のユーティリティ関数

// プリロード用のユーティリティ関数
export function preloadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    
    // 開発環境では相対パスを使用
    const imageSrc = src.startsWith('/') ? src : `/${src}`;
    
    img.onload = () => {
      // console.log(`画像プリロード成功: ${imageSrc}`);
      resolve();
    };
    img.onerror = (error) => {
      // console.error(`画像プリロード失敗: ${imageSrc}`, {
      //   error,
      //   naturalWidth: img.naturalWidth,
      //   naturalHeight: img.naturalHeight,
      //   complete: img.complete,
      //   src: img.src,
      //   originalSrc: src,
      //   processedSrc: imageSrc
      // });
      reject(error);
    };
    
    img.src = imageSrc;
  });
}

// 複数画像の一括プリロード
export function preloadImages(srcs: string[]): Promise<void[]> {
  return Promise.all(srcs.map(preloadImage));
}