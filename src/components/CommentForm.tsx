import React, { useState } from 'react';
import { Send, AlertCircle } from 'lucide-react';
import { localCache, cacheKeys } from '../lib/cache';

interface CommentFormProps {
  articleId: string;
  parentId?: string;
  onCommentAdded: () => void;
  onCancel?: () => void;
  placeholder?: string;
}

const CommentForm: React.FC<CommentFormProps> = ({ 
  articleId, 
  parentId, 
  onCommentAdded, 
  onCancel,
  placeholder = "コメントを入力してください..."
}) => {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState<number | null>(null);

  // 文字数カウント（全角1文字、半角0.5文字として計算）
  const getCharacterCount = (text: string) => {
    let count = 0;
    for (const char of text) {
      // 全角文字の判定（簡易版）
      if (char.match(/[^\x00-\x7F]/)) {
        count += 1; // 全角文字
      } else {
        count += 0.5; // 半角文字
      }
    }
    return count;
  };

  const characterCount = getCharacterCount(content);
  const isOverLimit = characterCount > 140;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!content.trim()) {
      setError('コメント内容を入力してください');
      return;
    }

    if (isOverLimit) {
      setError('文字数制限を超えています');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          articleId,
          name: name.trim(),
          content: content.trim(),
          parentId
        })
      });

      const result = await response.json();
      
      if (result.success) {
        setName('');
        setContent('');
        setRemaining(result.remaining);
        
        // コメントキャッシュを無効化
        localCache.delete(cacheKeys.comments(articleId));
        
        // 投稿後に少し待機してからコメントリストを更新
        setTimeout(() => {
          onCommentAdded();
        }, 500);
        if (onCancel) onCancel(); // 返信フォームの場合は閉じる
      } else {
        setError(result.error || 'コメントの投稿に失敗しました');
      }
    } catch (error) {
      console.error('Comment submission failed:', error);
      setError('コメントの投稿に失敗しました');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 mb-4">
      {parentId && (
        <div className="mb-3">
          <span className="text-sm text-gray-600">返信を投稿</span>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <input
            type="text"
            placeholder="名前（未入力時は「名無し_mania」）"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            maxLength={50}
          />
        </div>
        
        <div>
          <textarea
            placeholder={placeholder}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:border-transparent resize-none ${
              isOverLimit 
                ? 'border-red-300 focus:ring-red-500' 
                : 'border-gray-300 focus:ring-blue-500'
            }`}
            rows={4}
            required
          />
          <div className="flex justify-between items-center mt-1">
            <span className={`text-xs ${
              isOverLimit ? 'text-red-500' : 'text-gray-500'
            }`}>
              {characterCount.toFixed(1)}/140文字（全角140文字・半角280文字まで）
            </span>
            {remaining !== null && (
              <span className="text-xs text-gray-500">
                本日の残り投稿数: {remaining}回
              </span>
            )}
          </div>
        </div>
        
        {error && (
          <div className="flex items-center space-x-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}
        
        <div className="flex justify-between items-center">
          <div className="text-xs text-gray-500">
            <p>※ 1日20投稿まで</p>
            <p>※ 削除依頼は管理者まで連絡してください</p>
          </div>
          
          <div className="flex space-x-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                キャンセル
              </button>
            )}
            <button
              type="submit"
              disabled={loading || !content.trim() || isOverLimit}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{loading ? '投稿中...' : '投稿'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CommentForm;