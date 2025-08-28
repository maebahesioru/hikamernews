import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Heart, Lightbulb, HelpCircle, MessageCircle, ChevronDown, ChevronUp, Frown, Share } from 'lucide-react';
import { localCache, cacheKeys, cachedFetch, invalidateRatingCache } from '../lib/cache';
import CommentForm from './CommentForm';

interface Comment {
  id: string;
  name: string;
  content: string;
  timestamp?: number;
  createdAt?: string;
  parentId?: string;
  replies?: Comment[];
  ratings?: {
    empathy: number;
    understanding: number;
    hmm: number;
  };
}

interface CommentListProps {
  articleId: string;
  articleTitle?: string;
}

interface CommentItemProps {
  comment: Comment;
  articleId: string;
  articleTitle?: string;
  onCommentAdded: () => void;
  depth?: number;
}

const CommentItem: React.FC<CommentItemProps> = ({ 
  comment, 
  articleId, 
  articleTitle,
  onCommentAdded, 
  depth = 0 
}) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [showReplies, setShowReplies] = useState(false); // 返信の表示状態
  const [userRating, setUserRating] = useState<'empathy' | 'understanding' | 'hmm' | null>(null);
  // 安全なデフォルト値を設定
  const [ratings, setRatings] = useState(comment.ratings || {
    empathy: 0,
    understanding: 0,
    hmm: 0
  });
  const [optimisticRatings, setOptimisticRatings] = useState<typeof ratings | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingRatingRef = useRef<'empathy' | 'understanding' | 'hmm' | null>(null);

  // コンポーネントマウント時に評価データを初期化
  useEffect(() => {
    if (comment.ratings) {
      setRatings(comment.ratings);
    }
  }, [comment.ratings]);
  const [loading, setLoading] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);

  // コメントデータの検証
  if (!comment || !comment.id || !comment.name || !comment.content) {
    console.error('Invalid comment data:', comment);
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <p className="text-red-600 text-sm">コメントデータが不正です</p>
      </div>
    );
  }

  // 日付フォーマット関数
  const formatDate = (dateValue: string | number): string => {
    try {
      let date: Date;
      
      if (typeof dateValue === 'string') {
        // ISO文字列の場合
        date = new Date(dateValue);
      } else if (typeof dateValue === 'number') {
        // タイムスタンプの場合
        date = new Date(dateValue);
      } else {
        throw new Error('Invalid date format');
      }
      
      // 有効な日付かチェック
      if (isNaN(date.getTime())) {
        return '日付不明';
      }
      
      return date.toLocaleString('ja-JP', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      console.error('Date formatting error:', error);
      return '日付不明';
    }
  };

  // デバウンス付き評価送信
  const debouncedRatingSubmit = useCallback(async (ratingType: 'empathy' | 'understanding' | 'hmm') => {
    try {
      const response = await fetch('/api/ratings/comment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          commentId: comment.id,
          ratingType
        })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (result.success && result.ratings) {
        setRatings(result.ratings);
        setOptimisticRatings(null); // 楽観的更新をクリア
        
        // 評価状態を更新
        if (result.action === 'added') {
          setUserRating(ratingType);
          localStorage.setItem(`rating_${comment.id}`, ratingType);
        } else if (result.action === 'removed') {
          setUserRating(null);
          localStorage.removeItem(`rating_${comment.id}`);
        } else if (result.action === 'changed') {
          setUserRating(ratingType);
          localStorage.setItem(`rating_${comment.id}`, ratingType);
        }
        
        // キャッシュを無効化
        invalidateRatingCache(undefined, comment.id);
      } else {
        // エラー時は楽観的更新を元に戻す
        setOptimisticRatings(null);
        throw new Error(result.message || '評価に失敗しました');
      }
    } catch (error) {
      // エラー時は楽観的更新を元に戻す
      setOptimisticRatings(null);
      console.error('Rating failed:', error);
      alert(`評価に失敗しました: ${error instanceof Error ? error.message : '不明なエラー'}`);
    } finally {
      setLoading(false);
      pendingRatingRef.current = null;
    }
  }, [comment.id]);

  // コメント評価を送信（楽観的更新 + デバウンス）
  const handleRating = useCallback((ratingType: 'empathy' | 'understanding' | 'hmm') => {
    if (loading || pendingRatingRef.current) return;

    // 楽観的更新
    const currentRating = userRating;
    const newOptimisticRatings = { ...ratings };
    
    if (currentRating === ratingType) {
      // 同じ評価をクリック → 評価解除
      newOptimisticRatings[ratingType] = Math.max(0, ratings[ratingType] - 1);
      setUserRating(null);
    } else if (currentRating) {
      // 異なる評価をクリック → 評価変更
      newOptimisticRatings[currentRating] = Math.max(0, ratings[currentRating] - 1);
      newOptimisticRatings[ratingType] = ratings[ratingType] + 1;
      setUserRating(ratingType);
    } else {
      // 初回評価
      newOptimisticRatings[ratingType] = ratings[ratingType] + 1;
      setUserRating(ratingType);
    }
    
    setOptimisticRatings(newOptimisticRatings);
    setLoading(true);
    pendingRatingRef.current = ratingType;

    // デバウンス処理
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      debouncedRatingSubmit(ratingType);
    }, 300); // 300ms デバウンス
  }, [ratings, userRating, loading, debouncedRatingSubmit]);

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  // ローカルストレージから評価状態を復元
  useEffect(() => {
    const savedRating = localStorage.getItem(`rating_${comment.id}`);
    if (savedRating && ['empathy', 'understanding', 'hmm'].includes(savedRating)) {
      setUserRating(savedRating as 'empathy' | 'understanding' | 'hmm');
    } else {
      // 古い形式のデータをクリーンアップ
      ['empathy', 'understanding', 'hmm'].forEach(ratingType => {
        localStorage.removeItem(`rating_${comment.id}_${ratingType}`);
      });
      setUserRating(null);
    }
  }, [comment.id]);

  // X（Twitter）でシェア
  const handleShare = () => {
    const text = `「${articleTitle || '記事'}」のコメント:\n${comment.content}\n\n#ヒカマー新聞`;
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const ratingButtons = [
    {
      key: 'empathy' as const,
      label: '共感した',
      icon: Heart,
      color: 'text-red-600 hover:bg-red-50',
      activeColor: 'bg-red-100 text-red-700'
    },
    {
      key: 'understanding' as const,
      label: 'なるほど',
      icon: Lightbulb,
      color: 'text-yellow-600 hover:bg-yellow-50',
      activeColor: 'bg-yellow-100 text-yellow-700'
    },
    {
      key: 'hmm' as const,
      label: 'うーん',
      icon: Frown,
      color: 'text-gray-600 hover:bg-gray-50',
      activeColor: 'bg-gray-100 text-gray-700'
    }
  ];

  // エラーが発生した場合のフォールバック表示
  if (renderError) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
        <p className="text-yellow-700 text-sm">コメントの表示中にエラーが発生しました</p>
        <button 
          onClick={() => setRenderError(null)}
          className="text-yellow-600 hover:text-yellow-800 text-xs mt-1"
        >
          再試行
        </button>
      </div>
    );
  }

  try {
    return (
      <div className={`${depth > 0 ? 'ml-8 border-l-2 border-gray-200 pl-4' : ''} mb-4`}>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
        {/* コメントヘッダー */}
        <div className="flex justify-between items-start mb-3">
          <div>
            <span className="font-medium text-gray-900">{comment.name}</span>
            <span className="text-sm text-gray-500 ml-2">
              {formatDate(comment.createdAt || comment.timestamp)}
            </span>
          </div>
          <button
            onClick={handleShare}
            className="text-gray-400 hover:text-blue-500 transition-colors"
            title="Xでシェア"
          >
            <Share className="w-4 h-4" />
          </button>
        </div>

        {/* コメント内容 */}
        <div className="mb-4">
          <p className="text-gray-800 whitespace-pre-wrap">{comment.content}</p>
        </div>

        {/* 評価ボタン */}
        <div className="flex items-center justify-between">
          <div className="flex space-x-2">
            {ratingButtons.map(({ key, label, icon: Icon, color, activeColor }) => {
              const isRated = userRating === key;
              const count = optimisticRatings?.[key] ?? (ratings?.[key] || 0); // 楽観的更新データを優先
              
              return (
                <button
                  key={key}
                  onClick={() => handleRating(key)}
                  disabled={loading}
                  className={`
                    flex items-center space-x-1 px-2 py-1 rounded-md text-sm transition-all duration-200
                    ${isRated 
                      ? `${activeColor} hover:opacity-80` 
                      : `${color} hover:bg-opacity-75`
                    }
                    ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                  `}
                  title={isRated ? `${label}を取り消す` : (userRating ? `${label}に変更` : label)}
                >
                  <Icon className="w-4 h-4" />
                  <span>{count}</span>
                </button>
              );
            })}
          </div>

          {/* 返信ボタン - 親コメントのみ表示 */}
          {depth === 0 && ( // 親コメントのみ返信可能（2階層制限）
            <button
              onClick={() => setShowReplyForm(!showReplyForm)}
              className="flex items-center space-x-1 text-sm text-gray-600 hover:text-blue-600 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>返信</span>
            </button>
          )}
        </div>

        {/* 返信表示ボタン - コメント枠内に移動 */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-3 pt-3 border-t border-gray-100">
            <button
              onClick={() => setShowReplies(!showReplies)}
              className="flex items-center space-x-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {showReplies 
                  ? '返信を非表示' 
                  : `返信を表示(${comment.replies.length}件)`
                }
              </span>
            </button>
          </div>
        )}

        {/* 返信フォーム */}
        {showReplyForm && (
          <div className="mt-4 pt-3 border-t border-gray-100">
            <CommentForm
              articleId={articleId}
              parentId={comment.id}
              onCommentAdded={() => {
                setShowReplyForm(false);
                onCommentAdded();
              }}
              onCancel={() => setShowReplyForm(false)}
              placeholder={`${comment.name}さんに返信...`}
            />
          </div>
        )}
      </div>

        {/* 返信コメント */}
        {comment.replies && comment.replies.length > 0 && showReplies && (
          <div className="mt-2">
            {comment.replies.map((reply) => {
              // 返信データの検証
              if (!reply || !reply.id) {
                console.error('Invalid reply data:', reply);
                return null;
              }
              return (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  articleId={articleId}
                  articleTitle={articleTitle}
                  onCommentAdded={onCommentAdded}
                  depth={depth + 1}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  } catch (error) {
    console.error('Error rendering comment:', error, comment);
    setRenderError('レンダリングエラーが発生しました');
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
        <p className="text-red-600 text-sm">コメントの表示中にエラーが発生しました</p>
      </div>
    );
  }
};

const CommentList: React.FC<CommentListProps> = ({ articleId, articleTitle }) => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // コメントを取得
  const fetchComments = useCallback(async () => {
    try {
      setLoading(true);
      setError(''); // エラーをリセット
      
      console.log('Fetching comments for article:', articleId);
      const result = await cachedFetch(
        cacheKeys.comments(articleId),
        async () => {
          const response = await fetch(`/api/comments/${articleId}`);
          if (!response.ok) {
            const errorText = await response.text();
            console.error('Failed to fetch comments:', response.status, errorText);
            throw new Error('コメントの取得に失敗しました');
          }
          return response.json();
        },
        3 * 60 * 1000 // 3分キャッシュ
      );
      
      console.log('Comments fetched:', result);
      // コメントデータに安全なデフォルト値を設定
      const commentsWithDefaults = (result.comments || []).map((comment: Comment) => ({
        ...comment,
        ratings: comment.ratings || {
          empathy: 0,
          understanding: 0,
          hmm: 0
        },
        replies: comment.replies?.map((reply: Comment) => ({
          ...reply,
          ratings: reply.ratings || {
            empathy: 0,
            understanding: 0,
            hmm: 0
          }
        })) || []
      }));
      setComments(commentsWithDefaults);
    } catch (error) {
      console.error('Failed to fetch comments:', error);
      setError('コメントの取得に失敗しました');
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    fetchComments();
  }, [articleId]);

  const handleCommentAdded = () => {
    fetchComments();
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <p className="text-red-600">{error}</p>
        <button
          onClick={fetchComments}
          className="mt-2 text-blue-600 hover:text-blue-800"
        >
          再試行
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* コメント投稿フォーム */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">コメントを投稿</h3>
        <CommentForm
          articleId={articleId}
          onCommentAdded={handleCommentAdded}
        />
      </div>

      {/* コメント一覧 */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          コメント ({comments.length})
        </h3>
        
        {comments.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-6 text-center">
            <MessageCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-500">まだコメントがありません</p>
            <p className="text-sm text-gray-400 mt-1">最初のコメントを投稿してみませんか？</p>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <CommentItem
                key={comment.id}
                comment={comment}
                articleId={articleId}
                articleTitle={articleTitle}
                onCommentAdded={handleCommentAdded}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CommentList;