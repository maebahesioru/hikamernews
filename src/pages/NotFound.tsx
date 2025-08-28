import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import Layout from '@/components/Layout';

export default function NotFound() {
  return (
    <Layout>
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          {/* 404 大きな数字 */}
          <div className="mb-8">
            <h1 className="text-9xl font-bold text-gray-300 mb-4">404</h1>
            <div className="w-24 h-1 bg-[#1DA1F2] mx-auto mb-6"></div>
          </div>
          
          {/* エラーメッセージ */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-4">
              ページが見つかりません
            </h2>
            <p className="text-gray-600 leading-relaxed">
              お探しのページは存在しないか、移動または削除された可能性があります。
              <br />
              URLをご確認いただくか、ホームページからお探しください。
            </p>
          </div>
          
          {/* アクションボタン */}
          <div className="space-y-4">
            <Link
              to="/"
              className="inline-flex items-center gap-3 bg-[#1DA1F2] hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-lg hover:shadow-xl"
            >
              <Home size={20} />
              <span>ホームページに戻る</span>
            </Link>
            
            <div className="mt-4">
              <button
                onClick={() => window.history.back()}
                className="inline-flex items-center gap-2 text-gray-600 hover:text-[#1DA1F2] transition-colors duration-200"
              >
                <ArrowLeft size={16} />
                <span>前のページに戻る</span>
              </button>
            </div>
          </div>
          
          {/* 追加情報 */}
          <div className="mt-12 pt-8 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              問題が続く場合は、
              <a 
                href="https://x.com/hikamersnews" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-[#1DA1F2] hover:underline ml-1"
              >
                ヒカマー新聞 X
              </a>
              までお知らせください。
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
}