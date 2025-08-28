import { useState, useEffect } from 'react';
import Layout from '@/components/Layout';
import ArticleCard from '@/components/ArticleCard';
import Pagination from '@/components/Pagination';
import { getArticlesByPage, Article } from '@/utils/articles';

export default function Home() {
  const [currentPage, setCurrentPage] = useState(1);
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const articlesPerPage = 10;
  
  // 記事データを非同期で読み込む
  useEffect(() => {
    const loadArticles = async () => {
      setLoading(true);
      const startTime = performance.now();
      
      try {
        const { articles: loadedArticles, totalPages: loadedTotalPages } = await getArticlesByPage(currentPage, articlesPerPage);
        setArticles(loadedArticles);
        setTotalPages(loadedTotalPages);
        
        // パフォーマンス統計をログ出力
        const endTime = performance.now();
        const loadTime = Math.round(endTime - startTime);
        
        console.log(`記事読み込み完了: ${loadTime}ms`, {
          page: currentPage,
          articlesCount: loadedArticles.length
        });
      } catch (error) {
        console.error('記事の読み込みに失敗しました:', error);
        setArticles([]);
        setTotalPages(1);
      } finally {
        setLoading(false);
      }
    };
    
    loadArticles();
  }, [currentPage, articlesPerPage]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // ページ変更時にトップにスクロール
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <Layout>
      <div className="space-y-8">
        {/* ページタイトル */}
        <div className="text-center">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-800 mb-4">
            最新記事
          </h1>
          <p className="text-gray-600">
            ヒカマー界の最新情報をお届けします
          </p>
        </div>

        {/* 記事一覧 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {loading ? (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">記事を読み込み中...</p>
            </div>
          ) : articles.length > 0 ? (
            articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <p className="text-gray-500 text-lg">記事が見つかりませんでした</p>
            </div>
          )}
        </div>

        {/* ページネーション */}
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={handlePageChange}
        />
      </div>
    </Layout>
  );
}