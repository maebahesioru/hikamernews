import { useState } from 'react';
import { X, Send, ArrowLeft, AlertCircle, Plus, Minus } from 'lucide-react';

interface CommunityNoteFormProps {
  articleId: string;
  onClose: () => void;
  onSubmit: (content: string, sourceUrls?: string[]) => Promise<void>;
  isSubmitting: boolean;
}

export default function CommunityNoteForm({ 
  articleId, 
  onClose, 
  onSubmit, 
  isSubmitting 
}: CommunityNoteFormProps) {
  const [content, setContent] = useState('');
  const [sourceUrls, setSourceUrls] = useState<string[]>(['']);
  const [error, setError] = useState('');

  // ソースURL管理関数
  const addSourceUrlField = () => {
    if (sourceUrls.length < 5) { // 最大5個まで
      setSourceUrls([...sourceUrls, '']);
    }
  };

  const removeSourceUrlField = (index: number) => {
    if (sourceUrls.length > 1) {
      setSourceUrls(sourceUrls.filter((_, i) => i !== index));
    }
  };

  const updateSourceUrl = (index: number, value: string) => {
    const newUrls = [...sourceUrls];
    newUrls[index] = value;
    setSourceUrls(newUrls);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!content.trim()) {
      setError('補足内容を入力してください');
      return;
    }

    if (content.length > 500) {
      setError('補足内容は500文字以内で入力してください');
      return;
    }

    // ソースURLsの検証
    const validUrls: string[] = [];
    for (const url of sourceUrls) {
      if (url && url.trim()) {
        try {
          new URL(url.trim());
          validUrls.push(url.trim());
        } catch {
          setError(`無効なURLが含まれています: ${url}`);
          return;
        }
      }
    }

    try {
      await onSubmit(content.trim(), validUrls.length > 0 ? validUrls : undefined);
      setContent('');
      setSourceUrls(['']);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* ヘッダー */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">
            ヒカマーズコミュニティノート
          </h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded-full transition-colors"
            disabled={isSubmitting}
            title="閉じる"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* フォーム */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* 説明 */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <p className="text-sm text-blue-800">
              記事に関する追加情報や補足を投稿できます。事実に基づいた有用な情報の提供にご協力ください。
            </p>
          </div>

          {/* エラーメッセージ */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
              <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* 補足内容 */}
          <div>
            <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-2">
              補足を入力 <span className="text-red-500">*</span>
            </label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="この記事に関する追加情報や補足を入力してください..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1DA1F2] focus:border-transparent resize-none"
              rows={4}
              maxLength={500}
              disabled={isSubmitting}
              required
            />
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-gray-500">
                事実に基づいた情報の提供をお願いします
              </p>
              <p className={`text-xs ${
                content.length > 450 ? 'text-red-500' : 'text-gray-500'
              }`}>
                {content.length}/500
              </p>
            </div>
          </div>

          {/* ソースURLs */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">
                ソースURL（任意）
              </label>
              <button
                type="button"
                onClick={addSourceUrlField}
                disabled={sourceUrls.length >= 5 || isSubmitting}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus size={12} />
                追加
              </button>
            </div>
            
            {sourceUrls.map((url, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <input
                  type="url"
                  value={url}
                  onChange={(e) => updateSourceUrl(index, e.target.value)}
                  placeholder={`https://twitter.com/... など参考となるURL ${index + 1}`}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#1DA1F2] focus:border-transparent"
                  disabled={isSubmitting}
                />
                {sourceUrls.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeSourceUrlField(index)}
                    disabled={isSubmitting}
                    className="px-2 py-2 text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    title="URLを削除"
                  >
                    <Minus size={16} />
                  </button>
                )}
              </div>
            ))}
            
            <p className="text-xs text-gray-500 mt-1">
              Xのツイートリンクなど、情報の出典があれば入力してください（最大5個まで）
            </p>
          </div>

          {/* 注意事項 */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-xs text-yellow-800">
              <strong>注意:</strong> 不適切な内容や削除を希望される場合は管理者までご連絡ください。
              1IPアドレスあたり1日20投稿までの制限があります。
            </p>
          </div>

          {/* ボタン */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={isSubmitting}
            >
              <ArrowLeft size={16} />
              戻る
            </button>
            <button
              type="submit"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-[#1DA1F2] text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting || !content.trim()}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  送信中...
                </>
              ) : (
                <>
                  <Send size={16} />
                  送信
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}