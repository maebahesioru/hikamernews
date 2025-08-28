import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ThumbsUp, Eye, Lightbulb } from 'lucide-react';
import { localCache, cacheKeys, cachedFetch, invalidateRatingCache } from '../lib/cache';

interface ArticleRatingProps {
  articleId: string;
}

interface RatingData {
  learning: number;
  understandable: number;
  newPerspective: number;
}

const ArticleRating: React.FC<ArticleRatingProps> = ({ articleId }) => {
  const [ratings, setRatings] = useState<RatingData>({
    learning: 0,
    understandable: 0,
    newPerspective: 0
  });
  const [userRatings, setUserRatings] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [optimisticRatings, setOptimisticRatings] = useState<RatingData | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const pendingRatingRef = useRef<keyof RatingData | null>(null);

  // 評価データを取得（キャッシュ付き）
  const fetchRatings = useCallback(async () => {
    try {
      const data = await cachedFetch(
        cacheKeys.articleRatings(articleId),
        async () => {
          const response = await fetch(`/api/ratings/article/${articleId}`);
          if (!response.ok) throw new Error('Failed to fetch ratings');
          return response.json();
        },
        2 * 60 * 1000 // 2分キャッシュ
      );
      if (data.success && data.ratings) {
        setRatings(data.ratings);
      }
    } catch (error) {
      console.error('Failed to fetch ratings:', error);
    }
  }, [articleId]);

  // ユーザーの評価状態を取得（キャッシュ付き）
  const fetchUserRatings = useCallback(async () => {
    try {
      const userIp = 'anonymous'; // 実際の実装では適切なユーザー識別子を使用
      const data = await cachedFetch(
        cacheKeys.userArticleRating(articleId, userIp),
        async () => {
          const response = await fetch(`/api/ratings/article/user?articleId=${articleId}`);
          if (!response.ok) throw new Error('Failed to fetch user ratings');
          return response.json();
        },
        5 * 60 * 1000 // 5分キャッシュ
      );
      setUserRatings(new Set(data.userRatings || []));
    } catch (error) {
      console.error('Failed to fetch user ratings:', error);
    }
  }, [articleId]);

  useEffect(() => {
    fetchRatings();
    fetchUserRatings();
  }, [articleId]);

  // デバウンス付き評価送信
  const debouncedRatingSubmit = useCallback(async (ratingType: keyof RatingData) => {
    try {
      const response = await fetch('/api/ratings/article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          articleId,
          ratingType
        })
      });

      const result = await response.json();
      
      if (result.success) {
        setRatings(result.ratings);
        setOptimisticRatings(null); // 楽観的更新をクリア
        
        // 評価状態を更新
        if (result.action === 'added') {
          setUserRatings(new Set([ratingType]));
        } else if (result.action === 'removed') {
          setUserRatings(new Set());
        }
        
        // キャッシュを無効化
        invalidateRatingCache(articleId);
      } else {
        // エラー時は楽観的更新を元に戻す
        setOptimisticRatings(null);
        alert(result.message || '評価に失敗しました');
      }
    } catch (error) {
      // エラー時は楽観的更新を元に戻す
      setOptimisticRatings(null);
      console.error('Rating failed:', error);
      alert('評価に失敗しました');
    } finally {
      setLoading(false);
      pendingRatingRef.current = null;
    }
  }, [articleId]);

  // 評価を送信（楽観的更新 + デバウンス）
  const handleRating = useCallback((ratingType: keyof RatingData) => {
    if (loading || pendingRatingRef.current) return;

    // 楽観的更新
    const isCurrentlyRated = userRatings.has(ratingType);
    const newOptimisticRatings = { ...ratings };
    
    if (isCurrentlyRated) {
      // 評価解除
      newOptimisticRatings[ratingType] = Math.max(0, ratings[ratingType] - 1);
      setUserRatings(new Set());
    } else {
      // 新しい評価（他の評価を削除）
      userRatings.forEach(existingRating => {
        if (existingRating !== ratingType) {
          newOptimisticRatings[existingRating as keyof RatingData] = Math.max(0, ratings[existingRating as keyof RatingData] - 1);
        }
      });
      newOptimisticRatings[ratingType] = ratings[ratingType] + 1;
      setUserRatings(new Set([ratingType]));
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
  }, [ratings, userRatings, loading, debouncedRatingSubmit]);

  // クリーンアップ
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  const ratingButtons = [
    {
      key: 'learning' as keyof RatingData,
      label: '学びがある',
      icon: Lightbulb,
      color: 'text-yellow-600 hover:bg-yellow-50',
      activeColor: 'bg-yellow-100 text-yellow-700'
    },
    {
      key: 'understandable' as keyof RatingData,
      label: 'わかりやすい',
      icon: ThumbsUp,
      color: 'text-green-600 hover:bg-green-50',
      activeColor: 'bg-green-100 text-green-700'
    },
    {
      key: 'newPerspective' as keyof RatingData,
      label: '新しい視点',
      icon: Eye,
      color: 'text-blue-600 hover:bg-blue-50',
      activeColor: 'bg-blue-100 text-blue-700'
    }
  ];

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">この記事の評価</h3>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ratingButtons.map(({ key, label, icon: Icon, color, activeColor }) => {
          const isRated = userRatings.has(key);
          const count = optimisticRatings ? optimisticRatings[key] : ratings[key];
          
          return (
            <button
              key={key}
              onClick={() => handleRating(key)}
              disabled={loading}
              className={`
                flex flex-col items-center p-4 rounded-lg border-2 transition-all duration-200
                ${isRated 
                  ? `${activeColor} border-current cursor-pointer hover:opacity-80` 
                  : `${color} border-gray-200 hover:border-current cursor-pointer`
                }
                ${loading ? 'opacity-50' : ''}
              `}
            >
              <Icon className="w-6 h-6 mb-2" />
              <span className="text-sm font-medium mb-1">{label}</span>
              <span className="text-lg font-bold">{count}</span>
              {isRated && (
                <span className="text-xs text-gray-500 mt-1">評価済み（クリックで解除）</span>
              )}
            </button>
          );
        })}
      </div>
      
      <p className="text-xs text-gray-500 mt-4 text-center">
        ※ 一度に選択できる評価は1つまでです。評価済みのボタンをクリックすると評価を解除できます。
      </p>
    </div>
  );
};

export default ArticleRating;