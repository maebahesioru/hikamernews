import React, { useState, useRef, useEffect } from 'react';
import { LazyImageLoader } from '@/utils/performanceOptimization';

interface LazyImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
  placeholder?: string;
  placeholderClassName?: string;
  onLoad?: () => void;
  onError?: () => void;
}

export default function LazyImage({
  src,
  alt,
  title,
  className = '',
  placeholder = '/article-thumbnail.svg',
  placeholderClassName = '',
  onLoad,
  onError
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!imgRef.current || !src) return;
    
    const img = imgRef.current;
    
    // 画像が既にキャッシュされている場合は即座に表示
    if (img.complete && img.naturalHeight !== 0) {
      setIsLoaded(true);
      onLoad?.();
      return;
    }
    
    // 画像のsrcを直接設定（遅延読み込みを一時的に無効化）
    img.src = src;
    
    // data-src属性も設定（将来の遅延読み込み用）
    img.setAttribute('data-src', src);
    
    // LazyImageLoaderを使用して遅延読み込み
    // LazyImageLoader.observe(img);
    
    const handleLoad = () => {
      setIsLoaded(true);
      setHasError(false);
      onLoad?.();
    };
    
    const handleError = () => {
      // console.error(`画像読み込みエラー: ${src}`);
      setHasError(true);
      setIsLoaded(false);
      onError?.();
    };
    
    img.addEventListener('load', handleLoad);
    img.addEventListener('error', handleError);
    
    return () => {
      img.removeEventListener('load', handleLoad);
      img.removeEventListener('error', handleError);
    };
  }, [src, onError]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* プレースホルダー画像 */}
      {!isLoaded && !hasError && (
        <img
          src={placeholder}
          alt="読み込み中..."
          className={`absolute inset-0 w-full h-full object-cover blur-sm opacity-50 transition-opacity duration-300 ${placeholderClassName}`}
        />
      )}
      
      {/* メイン画像 */}
      <img
        ref={imgRef}
        alt={alt}
        title={title}
        className={`
          w-full h-full object-cover transition-all duration-300 lazy-loading
          ${isLoaded ? 'opacity-100' : 'opacity-0'}
          ${hasError ? 'hidden' : ''}
        `}
      />
      
      {/* エラー時のフォールバック */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
          <div className="text-center text-gray-500 dark:text-gray-400">
            <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <p className="text-sm">画像を読み込めませんでした</p>
          </div>
        </div>
      )}
      
      {/* 読み込み中のスケルトン */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 dark:from-gray-700 dark:via-gray-600 dark:to-gray-700 animate-pulse" />
      )}
    </div>
  );
}