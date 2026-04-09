import { ExternalLink, Twitter, Rss } from 'lucide-react';
import { useEffect } from 'react';

export default function LeftSidebar() {
  useEffect(() => {
    // Twitter埋め込みスクリプトを動的に読み込み
    const script = document.createElement('script');
    script.src = 'https://platform.twitter.com/widgets.js';
    script.async = true;
    script.charset = 'utf-8';
    document.head.appendChild(script);

    return () => {
      // クリーンアップ
      const existingScript = document.querySelector('script[src="https://platform.twitter.com/widgets.js"]');
      if (existingScript) {
        document.head.removeChild(existingScript);
      }
    };
  }, []);
  return (
    <aside className="w-full xl:w-96 bg-white rounded-lg shadow-md p-6 h-fit">
      {/* ソーシャル枠 */}
      <div className="mb-8">
        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
          ソーシャル
        </h3>
        <div className="space-y-3">
          <a
            href="https://x.com/hikamersnews"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 bg-[#1DA1F2] text-white rounded-lg hover:bg-blue-600 transition-colors duration-200"
          >
            <Twitter size={20} />
            <span className="font-medium">ヒカマー新聞 X</span>
            <ExternalLink size={16} className="ml-auto" />
          </a>
          <a
            href="https://w.atwiki.jp/hikamerwiki/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors duration-200"
          >
            <ExternalLink size={20} />
            <span className="font-medium">ヒカマーWiki</span>
            <ExternalLink size={16} className="ml-auto" />
          </a>
          <a
            href="/rss.xml"
            className="flex items-center gap-3 p-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors duration-200"
          >
            <Rss size={20} />
            <span className="font-medium">RSS フィード</span>
          </a>
        </div>
      </div>

      {/* ヒカマーズアカウント情報枠 */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
          <a
            href="https://x.com/hikamer_account"
            target="_blank"
            rel="noopener noreferrer"
            className="text-gray-800 hover:text-[#1DA1F2] transition-colors duration-200"
          >
            ヒカマーズアカウント情報
          </a>
        </h3>
        <div className="bg-gray-50 rounded-lg p-4">
          {/* Twitter タイムライン埋め込み */}
          <div className="twitter-embed-container">
            <a 
              className="twitter-timeline" 
              data-height="500" 
              data-theme="light" 
              data-chrome="noheader nofooter noborders transparent" 
              data-tweet-limit="3"
              href="https://twitter.com/hikamer_account?ref_src=twsrc%5Etfw"
            >
              Tweets by hikamer_account
            </a>
          </div>
        </div>
      </div>
    </aside>
  );
}