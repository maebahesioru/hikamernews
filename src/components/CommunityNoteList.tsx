import { useState, useEffect } from 'react';
import { ExternalLink, ThumbsUp, Meh, ThumbsDown, Clock, AlertTriangle } from 'lucide-react';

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

interface CommunityNoteListProps {
  articleId: string;
  notes: CommunityNote[];
  onRate: (noteId: string, ratingType: 'helpful' | 'somewhat' | 'notHelpful') => Promise<void>;
}

export default function CommunityNoteList({ articleId, notes, onRate }: CommunityNoteListProps) {
  const [ratingStates, setRatingStates] = useState<Record<string, boolean>>({});
  const [feedbackMessages, setFeedbackMessages] = useState<Record<string, string>>({});

  // 成功メッセージを受信するイベントリスナー
  useEffect(() => {
    const handleRatingSuccess = (event: CustomEvent) => {
      const { noteId, message } = event.detail;
      setFeedbackMessages(prev => ({ ...prev, [noteId]: message }));
      clearFeedback(noteId);
    };

    window.addEventListener('communityNoteRated', handleRatingSuccess as EventListener);
    return () => {
      window.removeEventListener('communityNoteRated', handleRatingSuccess as EventListener);
    };
  }, []);

  if (!notes || notes.length === 0) {
    return null;
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return '1時間未満前';
    } else if (diffInHours < 24) {
      return `${diffInHours}時間前`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      if (diffInDays < 7) {
        return `${diffInDays}日前`;
      } else {
        return date.toLocaleDateString('ja-JP', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
      }
    }
  };

  const handleRate = async (noteId: string, ratingType: 'helpful' | 'somewhat' | 'notHelpful') => {
    if (ratingStates[noteId]) return; // 既に評価中
    
    setRatingStates(prev => ({ ...prev, [noteId]: true }));
    setFeedbackMessages(prev => ({ ...prev, [noteId]: '処理中...' }));
    
    try {
      await onRate(noteId, ratingType);
      // 成功時のフィードバックメッセージは親コンポーネントで処理される
    } catch (error) {
      console.error('評価エラー:', error);
      setFeedbackMessages(prev => ({ ...prev, [noteId]: '評価に失敗しました' }));
      setTimeout(() => {
        setFeedbackMessages(prev => ({ ...prev, [noteId]: '' }));
      }, 3000);
    } finally {
      setRatingStates(prev => ({ ...prev, [noteId]: false }));
    }
  };

  // フィードバックメッセージをクリアする関数
  const clearFeedback = (noteId: string) => {
    setTimeout(() => {
      setFeedbackMessages(prev => ({ ...prev, [noteId]: '' }));
    }, 2000);
  };

  const getRatingButtonClass = (ratingType: string, userRating: string | null | undefined, isLoading: boolean = false) => {
    const baseClass = "flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors";
    const isActive = userRating === ratingType;
    
    if (isLoading) {
      return `${baseClass} bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400 border border-gray-300 dark:border-gray-600 cursor-not-allowed opacity-50`;
    }
    
    if (isActive) {
      switch (ratingType) {
        case 'helpful':
          return `${baseClass} bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-600 shadow-sm`;
        case 'somewhat':
          return `${baseClass} bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 border border-yellow-300 dark:border-yellow-600 shadow-sm`;
        case 'notHelpful':
          return `${baseClass} bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-600 shadow-sm`;
        default:
          return `${baseClass} bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600 shadow-sm`;
      }
    }
    
    return `${baseClass} bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-4">
        <AlertTriangle size={20} className="text-blue-500" />
        <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
          ヒカマーズコミュニティノート
        </h3>
      </div>
      
      <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg p-3 mb-4">
        <p className="text-sm text-blue-800 dark:text-blue-200">
          コミュニティによって投稿された追加情報です。内容の正確性については各自でご判断ください。
        </p>
      </div>

      {notes.map((note) => (
        <div key={note.id} className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4">
          {/* ノート内容 */}
          <div className="mb-3">
            <p className="text-gray-800 dark:text-gray-100 leading-relaxed whitespace-pre-wrap">
              {note.content}
            </p>
          </div>

          {/* ソースURLs */}
          {note.sourceUrls && note.sourceUrls.length > 0 && (
            <div className="mb-3">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                参考リンク:
              </div>
              <div className="flex flex-wrap gap-2">
                {note.sourceUrls.map((url, index) => (
                  <a
                    key={index}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 text-sm underline"
                  >
                    <ExternalLink size={14} />
                    リンク {index + 1}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* メタ情報 */}
          <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-3">
            <div className="flex items-center gap-1">
              <Clock size={12} />
              <span>{formatDate(note.createdAt)}</span>
            </div>
          </div>

          {/* 評価ボタン */}
          <div className="border-t border-yellow-300 dark:border-yellow-600 pt-3">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-gray-700 dark:text-gray-200 font-medium">
                このコミュニティノートは役に立ちましたか？
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleRate(note.id, 'helpful')}
                  disabled={ratingStates[note.id]}
                  className={getRatingButtonClass('helpful', note.userRating, ratingStates[note.id])}
                >
                  {ratingStates[note.id] ? (
                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <ThumbsUp size={12} />
                  )}
                  はい
                  {note.ratings && note.ratings.helpful > 0 && (
                    <span className="ml-1">({note.ratings.helpful})</span>
                  )}
                </button>
                
                <button
                  onClick={() => handleRate(note.id, 'somewhat')}
                  disabled={ratingStates[note.id]}
                  className={getRatingButtonClass('somewhat', note.userRating, ratingStates[note.id])}
                >
                  {ratingStates[note.id] ? (
                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Meh size={12} />
                  )}
                  少し
                  {note.ratings && note.ratings.somewhat > 0 && (
                    <span className="ml-1">({note.ratings.somewhat})</span>
                  )}
                </button>
                
                <button
                  onClick={() => handleRate(note.id, 'notHelpful')}
                  disabled={ratingStates[note.id]}
                  className={getRatingButtonClass('notHelpful', note.userRating, ratingStates[note.id])}
                >
                  {ratingStates[note.id] ? (
                    <div className="w-3 h-3 border border-current border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <ThumbsDown size={12} />
                  )}
                  いいえ
                  {note.ratings && note.ratings.notHelpful > 0 && (
                    <span className="ml-1">({note.ratings.notHelpful})</span>
                  )}
                </button>
              </div>
            </div>
            
            {/* フィードバックメッセージ */}
            {feedbackMessages[note.id] && (
              <div className="text-xs text-center py-1">
                <span className={`px-2 py-1 rounded ${
                  feedbackMessages[note.id].includes('失敗') 
                    ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                    : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                }`}>
                  {feedbackMessages[note.id]}
                </span>
              </div>
            )}
            
            {/* 評価状態の説明 */}
            {note.userRating && (
              <div className="text-xs text-center text-gray-500 dark:text-gray-400 mt-1">
                現在の評価: {note.userRating === 'helpful' ? 'はい' : note.userRating === 'somewhat' ? '少し' : 'いいえ'} (再度クリックで解除)
              </div>
            )}
          </div>
        </div>
      ))}
      
      <div className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3">
        <p className="text-xs text-gray-600 dark:text-gray-300">
          <strong>注意:</strong> 不適切な内容の削除要請は管理者までご連絡ください。
          コミュニティノートは情報の補足を目的としており、内容の正確性を保証するものではありません。
        </p>
      </div>
    </div>
  );
}