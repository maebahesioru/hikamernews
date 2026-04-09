import { ExternalLink, Twitter } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#657786] text-white mt-12">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center">
          {/* お問い合わせボタン */}
          <div className="mb-6">
            <a
              href="https://x.com/hikamersnews"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-3 bg-[#1DA1F2] hover:bg-blue-600 text-white px-6 py-3 rounded-lg font-medium transition-colors duration-200 shadow-lg hover:shadow-xl"
            >
              <Twitter size={20} />
              <span>ご意見・ご要望・広告掲載はこちらへ</span>
              <ExternalLink size={16} />
            </a>
          </div>
          
          {/* サイト名とリンク */}
          <div className="border-t border-gray-500 pt-6">
            <h2 className="text-2xl font-bold text-white mb-2">
              ヒカマー新聞
            </h2>
            <p className="text-gray-300 text-sm mb-4">
              ヒカマー界の最新情報をお届けします
            </p>
            <div className="flex justify-center">
              <Link
                to="/Privacy-policy"
                className="text-gray-300 hover:text-white text-sm underline transition-colors"
              >
                プライバシーポリシー
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}