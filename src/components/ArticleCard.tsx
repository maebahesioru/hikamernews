import { Link } from 'react-router-dom';
import { Calendar, Tag } from 'lucide-react';
import type { Article } from '@/utils/articles';
import LazyImage from './LazyImage';
import { PerformanceMonitor } from '@/utils/performanceOptimization';

interface ArticleCardProps {
  article: Article;
}

export default function ArticleCard({ article }: ArticleCardProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  return (
    <article className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 overflow-hidden group">
      <Link to={`/article/${article.slug}`} className="block">
        {/* サムネイル画像 */}
        <div className="aspect-video w-full overflow-hidden">
          <LazyImage
            src={article.thumbnail || '/article-thumbnail.svg'}
            alt={article.title}
            className="group-hover:scale-105 transition-transform duration-300"
            onLoad={() => {
              // 画像読み込み完了時のパフォーマンス測定
              if (process.env.NODE_ENV === 'development') {
                console.log(`📸 サムネイル読み込み完了: ${article.title}`);
              }
            }}
          />
        </div>
        {/* 記事ヘッダー */}
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-3 group-hover:text-[#1DA1F2] transition-colors duration-200 line-clamp-2">
            {article.title}
          </h2>
          
          {/* メタ情報 */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
            <div className="flex items-center gap-1">
              <Calendar size={16} />
              <span>{formatDate(article.date)}</span>
            </div>
            {article.author && (
              <div className="flex items-center gap-1">
                <span>{article.author}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Tag size={16} />
              <span className="bg-[#1DA1F2] text-white px-2 py-1 rounded-full text-xs">
                {article.category}
              </span>
            </div>
          </div>
          
          {/* 記事の抜粋 */}
          <p className="text-gray-700 leading-relaxed line-clamp-3 mb-4">
            {article.excerpt}
          </p>
          
          {/* タグ */}
          <div className="flex flex-wrap gap-2">
            {article.tags.slice(0, 3).map((tag, index) => (
              <span
                key={index}
                className="bg-gray-100 text-gray-700 px-2 py-1 rounded-full text-xs hover:bg-gray-200 transition-colors"
              >
                #{tag}
              </span>
            ))}
            {article.tags.length > 3 && (
              <span className="text-gray-500 text-xs px-2 py-1">
                +{article.tags.length - 3}個のタグ
              </span>
            )}
          </div>
        </div>
        
        {/* 読み続けるボタン */}
        <div className="px-6 pb-6">
          <div className="inline-flex items-center text-[#1DA1F2] font-medium text-sm group-hover:text-blue-600 transition-colors">
            続きを読む
            <svg 
              className="ml-2 w-4 h-4 transform group-hover:translate-x-1 transition-transform" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </div>
        </div>
      </Link>
    </article>
  );
}