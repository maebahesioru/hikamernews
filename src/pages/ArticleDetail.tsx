import { useParams, Navigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Calendar, Tag, ArrowLeft, Share, Copy, Check, MessageSquarePlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import Layout from '@/components/Layout';
import { getArticleBySlug, getArticleContent, Article } from '@/utils/articles';
import LazyImage from '@/components/LazyImage';
import { PerformanceMonitor } from '@/utils/performanceOptimization';
import ArticleRating from '@/components/ArticleRating';
import CommentList from '@/components/CommentList';
import CommunityNoteForm from '@/components/CommunityNoteForm';
import CommunityNoteList from '@/components/CommunityNoteList';

interface CommunityNote {
  id: string;
  articleId: string;
  content: string;
  sourceUrls?: string[];
  userIp: string;
  createdAt: string;
  userRating?: string | null;
  ratings?: {
    helpful: number;
    somewhat: number;
    notHelpful: number;
  };
}

export default function ArticleDetail() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showCommunityNoteForm, setShowCommunityNoteForm] = useState(false);
  const [communityNotes, setCommunityNotes] = useState<CommunityNote[]>([]);
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  
  useEffect(() => {
    const loadArticle = async () => {
      if (!slug) {
        setNotFound(true);
        setLoading(false);
        return;
      }
      
      try {
        // まず記事のメタデータを取得（Cookieキャッシュから高速取得）
        const loadedArticle = await getArticleBySlug(slug);
        if (loadedArticle) {
          // メタデータが取得できた場合、まず表示
          setArticle(loadedArticle);
          
          // コンテンツが不完全な場合（Cookieキャッシュから取得した軽量版）、完全なコンテンツを取得
          if (!loadedArticle.content || loadedArticle.content.length < 100) {
            const fullContent = await getArticleContent(slug);
            setArticle(prev => prev ? { ...prev, content: fullContent } : null);
          }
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

  // コミュニティノートを読み込む
  useEffect(() => {
    const loadCommunityNotes = async () => {
      if (!slug) return;
      
      try {
        const response = await fetch(`/api/community-notes/${slug}`);
        if (response.ok) {
          const data = await response.json();
          setCommunityNotes(data.notes || []);
        }
      } catch (error) {
        console.error('コミュニティノート読み込みエラー:', error);
      }
    };

    loadCommunityNotes();
  }, [slug]);

  // コミュニティノート投稿
  const handleSubmitCommunityNote = async (content: string, sourceUrls?: string[]) => {
    if (!slug) return;
    
    setIsSubmittingNote(true);
    
    try {
      const response = await fetch(`/api/community-notes/${slug}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content, sourceUrls }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'コミュニティノートの投稿に失敗しました');
      }
      
      // 新しいノートをリストに追加
      setCommunityNotes(prev => [data.note, ...prev]);
      setShowCommunityNoteForm(false);
    } catch (error) {
      throw error;
    } finally {
      setIsSubmittingNote(false);
    }
  };

  // コミュニティノート評価
  const handleRateCommunityNote = async (noteId: string, ratingType: 'helpful' | 'somewhat' | 'notHelpful') => {
    if (!slug) return;
    
    try {
      const response = await fetch(`/api/community-notes/${slug}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          action: 'rate',
          noteId,
          ratingType 
        }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || '評価に失敗しました');
      }
      
      // 評価とユーザーの評価状態を更新
      setCommunityNotes(prev => 
        prev.map(note => 
          note.id === noteId 
            ? { 
                ...note, 
                ratings: data.ratings,
                userRating: data.userRating
              }
            : note
        )
      );
      
      // 成功メッセージを一時的に表示
      const targetNote = communityNotes.find(note => note.id === noteId);
      if (targetNote) {
        // CommunityNoteListコンポーネントのフィードバック機能を使用
        const event = new CustomEvent('communityNoteRated', {
          detail: { noteId, message: data.message }
        });
        window.dispatchEvent(event);
      }
    } catch (error) {
      console.error('コミュニティノート評価エラー:', error);
      throw error; // エラーを再スローしてCommunityNoteListで処理
    }
  };
  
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

  const handleShareToBluesky = () => {
    const url = window.location.href;
    const text = `${article?.title} - ヒカマー新聞`;
    const shareUrl = `https://bsky.app/intent/compose?text=${encodeURIComponent(text + '\n' + url)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareToLine = () => {
    const url = window.location.href;
    const text = `${article?.title} - ヒカマー新聞`;
    const shareUrl = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareToMisskey = () => {
    const url = window.location.href;
    const text = `${article?.title} - ヒカマー新聞`;
    const shareUrl = `https://misskey.io/share?text=${encodeURIComponent(text + '\n' + url)}`;
    window.open(shareUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareToFacebook = () => {
    const url = window.location.href;
    const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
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
          <div className="flex flex-wrap gap-2 mb-4">
            <button
              onClick={handleShareToX}
              className="inline-flex items-center gap-1 bg-black text-white px-3 py-1.5 rounded-md hover:bg-gray-800 transition-colors text-xs font-medium"
            >
              <Share size={14} />
              X
            </button>
            <button
              onClick={handleShareToBluesky}
              className="inline-flex items-center gap-1 bg-blue-500 text-white px-3 py-1.5 rounded-md hover:bg-blue-600 transition-colors text-xs font-medium"
            >
              <Share size={14} />
              Bluesky
            </button>
            <button
              onClick={handleShareToLine}
              className="inline-flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-md hover:bg-green-600 transition-colors text-xs font-medium"
            >
              <Share size={14} />
              LINE
            </button>
            <button
              onClick={handleShareToMisskey}
              className="inline-flex items-center gap-1 bg-purple-500 text-white px-3 py-1.5 rounded-md hover:bg-purple-600 transition-colors text-xs font-medium"
            >
              <Share size={14} />
              Misskey
            </button>
            <button
              onClick={handleShareToFacebook}
              className="inline-flex items-center gap-1 bg-blue-600 text-white px-3 py-1.5 rounded-md hover:bg-blue-700 transition-colors text-xs font-medium"
            >
              <Share size={14} />
              Facebook
            </button>
            <button
              onClick={handleCopyLink}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md transition-colors text-xs font-medium ${
                copied
                  ? 'bg-green-100 text-green-700 border border-green-300'
                  : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
              }`}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? 'コピー完了' : 'コピー'}
            </button>
          </div>

        </div>
        
        {/* コミュニティノート表示 */}
        {communityNotes.length > 0 && (
          <div className="p-6 md:p-8 border-b border-gray-200">
            <CommunityNoteList 
              articleId={slug!} 
              notes={communityNotes} 
              onRate={handleRateCommunityNote} 
            />
          </div>
        )}
        
        {/* 記事本文 */}
        <div className="p-6 md:p-8">
             <ReactMarkdown 
               remarkPlugins={[remarkGfm]}
               components={{
                 h1: ({ children }) => (
                  <h1 className="text-2xl md:text-3xl font-bold text-gray-800 dark:text-gray-100 mb-6 mt-8 first:mt-0 border-b-2 border-[#1DA1F2] pb-2">
                     {children}
                   </h1>
                 ),
                 h2: ({ children }) => (
                  <h2 className="text-xl md:text-2xl font-bold text-gray-800 dark:text-gray-100 mb-4 mt-8 first:mt-0">
                     {children}
                   </h2>
                 ),
                 h3: ({ children }) => (
                  <h3 className="text-lg md:text-xl font-bold text-gray-800 dark:text-gray-100 mb-3 mt-6 first:mt-0">
                     {children}
                   </h3>
                 ),
                 h4: ({ children }) => (
                 <h4 className="text-base md:text-lg font-semibold text-gray-800 dark:text-gray-100 mb-2 mt-4 first:mt-0">
                    {children}
                  </h4>
                ),
                h5: ({ children }) => (
                 <h5 className="text-sm md:text-base font-semibold text-gray-800 dark:text-gray-100 mb-2 mt-3 first:mt-0">
                    {children}
                  </h5>
                ),
                h6: ({ children }) => (
                 <h6 className="text-sm font-semibold uppercase tracking-wide text-gray-800 dark:text-gray-100 mb-2 mt-3 first:mt-0">
                    {children}
                  </h6>
                ),
                 p: ({ children }) => (
                  <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4">
                     {children}
                   </p>
                 ),
                 ul: ({ children }) => (
                  <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 mb-4 space-y-2">
                     {children}
                   </ul>
                 ),
                 ol: ({ children }) => (
                  <ol className="list-decimal list-inside text-gray-700 dark:text-gray-300 mb-4 space-y-2">
                     {children}
                   </ol>
                 ),

                 blockquote: ({ children }) => (
                  <blockquote className="border-l-4 border-[#1DA1F2] pl-4 py-2 my-4 bg-blue-50 dark:bg-gray-800 text-gray-700 dark:text-gray-300 italic">
                     {children}
                   </blockquote>
                 ),
                 code: ({ children }) => (
                  <code className="bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 px-2 py-1 rounded text-sm font-mono">
                     {children}
                   </code>
                 ),
                 pre: ({ children }) => (
                  <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto mb-4">
                     {children}
                   </pre>
                 ),
                 strong: ({ children }) => (
                  <strong className="font-bold text-gray-800 dark:text-gray-100">{children}</strong>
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
                 img: ({ src, alt, title }) => {
                   if (__DEV__) {
                     PerformanceMonitor.measureImageLoad(`記事内画像: ${alt || src}`);
                   }
                   return (
                     <div className="my-6">
                       <LazyImage
                         src={src || ''}
                         alt={alt || ''}
                         title={title}
                         className="w-full h-auto rounded-lg shadow-md"
                         placeholderClassName="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center"
                       />
                       {alt && (
                         <p className="text-sm text-gray-600 text-center mt-2 italic">
                           {alt}
                         </p>
                       )}
                     </div>
                   );
                 },
               }}
             >
               {article.content}
             </ReactMarkdown>
           </div>
        
        {/* コミュニティノート投稿ボタン */}
        <div className="p-6 md:p-8 border-t border-gray-200">
          <div className="text-center mb-4">
            <p className="text-sm text-gray-600 leading-relaxed">
              この記事に事実と異なる虚偽の内容が含まれている場合は、<br />
              お手数ですがコミュニティノートの投稿をお願いいたします。
            </p>
          </div>
          <div className="flex justify-center">
            <button
              onClick={() => setShowCommunityNoteForm(true)}
              className="inline-flex items-center gap-2 bg-[#1DA1F2] text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors font-medium"
            >
              <MessageSquarePlus size={18} />
              コミュニティノートを投稿
            </button>
          </div>
        </div>
        
        {/* 記事評価機能 */}
        <div className="p-6 md:p-8 border-t border-gray-200">
          <ArticleRating articleId={slug!} />
        </div>
        
        {/* コメント機能 */}
        <div className="p-6 md:p-8 border-t border-gray-200">
          <CommentList articleId={slug!} articleTitle={article.title} />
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
      
      {/* コミュニティノート投稿フォーム */}
      {showCommunityNoteForm && (
        <CommunityNoteForm
          articleId={slug!}
          onClose={() => setShowCommunityNoteForm(false)}
          onSubmit={handleSubmitCommunityNote}
          isSubmitting={isSubmittingNote}
        />
      )}
    </Layout>
  );
}