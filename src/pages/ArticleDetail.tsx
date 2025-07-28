import { useParams, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Calendar, Tag, ArrowLeft, Share, Copy, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '@/components/Layout';
import { getArticleBySlug, Article } from '@/utils/articles';

export default function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  
  useEffect(() => {
    const loadArticle = async () => {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      
      try {
        const loadedArticle = await getArticleBySlug(slug);
        if (loadedArticle) {
          setArticle(loadedArticle);
        } else {
          setNotFound(true);
        }
      } catch (error) {
        console.error('記事の読み込みに失敗しました:', error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };
    
    loadArticle();
  }, [slug]);
  
  if (!slug) {
    return <Navigate to="/" replace />;
  }
  
  if (loading) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">記事を読み込み中...</p>
        </div>
      </Layout>
    );
  }
  
  if (notFound || !article) {
    return (
      <Layout>
        <div className="text-center py-12">
          <h1 className="text-2xl font-bold text-gray-800 mb-4">記事が見つかりません</h1>
          <p className="text-gray-600 mb-6">お探しの記事は存在しないか、削除された可能性があります。</p>
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 bg-[#1DA1F2] text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition-colors"
          >
            <ArrowLeft size={20} />
            トップページに戻る
          </Link>
        </div>
      </Layout>
    );
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('ja-JP', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const handleShareToX = () => {
    const url = window.location.href;
    const text = `${article?.title} - ヒカマー新聞`;
    const shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('リンクのコピーに失敗しました:', err);
    }
  };

  return (
    <Layout>
      <article className="bg-white rounded-lg shadow-md overflow-hidden">
        {/* 記事ヘッダー */}
        <div className="p-6 md:p-8 border-b border-gray-200">
          {/* 戻るボタン */}
          <div className="mb-6">
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 text-[#1DA1F2] hover:text-blue-600 transition-colors text-sm font-medium"
            >
              <ArrowLeft size={16} />
              記事一覧に戻る
            </Link>
          </div>
          
          {/* タイトル */}
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-800 mb-6 leading-tight">
            {article.title}
          </h1>
          
          {/* メタ情報 */}
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-6">
            <div className="flex items-center gap-2">
              <Calendar size={16} />
              <span>{formatDate(article.date)}</span>
            </div>
            {article.author && (
              <div className="flex items-center gap-2">
                <span>{article.author}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <Tag size={16} />
              <span className="bg-[#1DA1F2] text-white px-3 py-1 rounded-full text-xs font-medium">
                {article.category}
              </span>
            </div>
          </div>
          
          {/* タグ */}
          <div className="flex flex-wrap gap-2 mb-6">
            {article.tags.map((tag, index) => (
              <span
                key={index}
                className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm hover:bg-gray-200 transition-colors"
              >
                #{tag}
              </span>
            ))}
          </div>

          {/* シェアボタン */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleShareToX}
              className="inline-flex items-center gap-2 bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors text-sm font-medium"
            >
              <Share size={16} />
              Xでシェア
            </button>
            <button
              onClick={handleCopyLink}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                copied
                  ? 'bg-green-100 text-green-700 border border-green-300'
                  : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
              }`}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? 'コピー完了！' : 'リンクをコピー'}
            </button>
          </div>
        </div>
        
        {/* 記事本文 */}
        <div className="p-6 md:p-8">
          <div className="prose prose-lg max-w-none">
            <ReactMarkdown 
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-800 mb-6 mt-8 first:mt-0 border-b-2 border-[#1DA1F2] pb-2">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => (
                  <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-4 mt-8 first:mt-0">
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3 className="text-lg md:text-xl font-bold text-gray-800 mb-3 mt-6 first:mt-0">
                    {children}
                  </h3>
                ),
                p: ({ children }) => (
                  <p className="text-gray-700 leading-relaxed mb-4">
                    {children}
                  </p>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc list-inside text-gray-700 mb-4 space-y-2">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal list-inside text-gray-700 mb-4 space-y-2">
                    {children}
                  </ol>
                ),

                blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-[#1DA1F2] pl-4 py-2 my-4 bg-blue-50 text-gray-700 italic">
                    {children}
                  </blockquote>
                ),
                code: ({ children }) => (
                  <code className="bg-gray-100 text-gray-800 px-2 py-1 rounded text-sm font-mono">
                    {children}
                  </code>
                ),
                pre: ({ children }) => (
                  <pre className="bg-gray-100 p-4 rounded-lg overflow-x-auto mb-4">
                    {children}
                  </pre>
                ),
                strong: ({ children }) => (
                  <strong className="font-bold text-gray-800">{children}</strong>
                ),
                a: ({ href, children }) => (
                  <a 
                    href={href} 
                    className="text-[#1DA1F2] hover:text-blue-600 underline" 
                    target="_blank" 
                    rel="noopener noreferrer"
                  >
                    {children}
                  </a>
                ),
              }}
            >
              {article.content}
            </ReactMarkdown>
          </div>
        </div>
        
        {/* 記事フッター */}
        <div className="p-6 md:p-8 border-t border-gray-200 bg-gray-50">
          <div className="text-center">
            <Link 
              to="/" 
              className="inline-flex items-center gap-2 bg-[#1DA1F2] text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition-colors font-medium"
            >
              <ArrowLeft size={20} />
              記事一覧に戻る
            </Link>
          </div>
        </div>
      </article>
    </Layout>
  );
}