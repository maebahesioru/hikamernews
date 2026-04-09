import { useState, useMemo, useEffect } from 'react';
import { Search, ExternalLink, Shuffle } from 'lucide-react';
import Fuse from 'fuse.js';
import { getArticles, type Article } from '@/utils/articles';
import { loadAds, getActiveAds, type Ad, type AdSettings } from '@/utils/ads';
import { Link, useNavigate } from 'react-router-dom';
import LazyImage from './LazyImage';
import { preloadImage } from '@/utils/imagePreloader';

interface SearchResultProps {
  results: Article[];
  onClose: () => void;
}

function SearchResults({ results, onClose }: SearchResultProps) {
  if (results.length === 0) {
    return (
      <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 p-4 z-50">
        <p className="text-gray-500 text-sm">検索結果が見つかりませんでした</p>
      </div>
    );
  }

  return (
    <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg mt-1 max-h-96 overflow-y-auto z-50">
      {results.map((article) => (
        <Link
          key={article.id}
          to={`/article/${article.slug}`}
          className="block p-3 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
          onClick={onClose}
        >
          <h4 className="font-medium text-gray-800 text-sm mb-1 line-clamp-2">
            {article.title}
          </h4>
          <p className="text-xs text-gray-500 mb-1">{article.date}</p>
          <p className="text-xs text-gray-600 line-clamp-2">{article.excerpt}</p>
        </Link>
      ))}
    </div>
  );
}

export default function RightSidebar() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showResults, setShowResults] = useState(false);
  const [searchMode, setSearchMode] = useState<'fuzzy' | 'exact'>('fuzzy');
  const [articles, setArticles] = useState<Article[]>([]);
  const [ads, setAds] = useState<Ad[]>([]);
  const [adSettings, setAdSettings] = useState<AdSettings>({
    contact_url: 'https://x.com/hikamersnews',
    contact_text: '広告掲載のお問い合わせ',
    max_ads: 3
  });
  const [loading, setLoading] = useState(true);

  // 記事データと広告データを非同期で読み込む
  useEffect(() => {
    const loadData = async () => {
      try {
        const [loadedArticles, adData] = await Promise.all([
          getArticles(),
          loadAds()
        ]);
        setArticles(loadedArticles);
        const activeAds = getActiveAds(adData.ads);

        setAds(activeAds);
        setAdSettings(adData.settings);
        
        // プリロード処理は一時的に無効化（エラー回避のため）
        // setTimeout(() => {
        //   activeAds.forEach(ad => {
        //     if (ad.image) {
        //       preloadImage(ad.image).catch(error => {
        //         console.warn(`広告画像のプリロードに失敗: ${ad.image}`, error);
        //       });
        //     }
        //   });
        // }, 100);
      } catch (error) {
        console.error('データの読み込みに失敗しました:', error);
        setArticles([]);
      } finally {
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Fuse.jsの設定
  const fuse = useMemo(() => {
    return new Fuse(articles, {
      keys: ['title', 'content', 'excerpt', 'tags'],
      threshold: searchMode === 'fuzzy' ? 0.3 : 0.0,
      includeScore: true,
    });
  }, [articles, searchMode]);

  // 検索結果
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    
    if (searchMode === 'exact') {
      // 完全一致検索
      const query = searchQuery.toLowerCase();
      return articles.filter(article => 
        article.title.toLowerCase().includes(query) ||
        article.content.toLowerCase().includes(query) ||
        article.excerpt.toLowerCase().includes(query) ||
        article.tags.some(tag => tag.toLowerCase().includes(query))
      );
    } else {
      // あいまい検索（Fuse.js）
      return fuse.search(searchQuery).map(result => result.item);
    }
  }, [searchQuery, searchMode, articles, fuse]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    setShowResults(true);
  };

  const handleSearchModeChange = (mode: 'fuzzy' | 'exact') => {
    setSearchMode(mode);
    setShowResults(false);
    setSearchQuery('');
  };

  const handleRandomArticle = () => {
    if (articles.length === 0) return;
    const randomIndex = Math.floor(Math.random() * articles.length);
    const randomArticle = articles[randomIndex];
    navigate(`/article/${randomArticle.slug}`);
  };

  return (
    <aside className="w-full md:max-w-md xl:w-80 mx-auto xl:mx-0 space-y-6">
      {/* 検索バー */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
          記事検索
        </h3>
        
        {/* 検索モード切り替え */}
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => handleSearchModeChange('fuzzy')}
            disabled={loading}
            className={`px-3 py-1 text-xs rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              searchMode === 'fuzzy'
                ? 'bg-[#1DA1F2] text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-200 dark:text-gray-900 dark:hover:bg-gray-300'
            }`}
          >
            あいまい検索
          </button>
          <button
            onClick={() => handleSearchModeChange('exact')}
            disabled={loading}
            className={`px-3 py-1 text-xs rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              searchMode === 'exact'
                ? 'bg-[#1DA1F2] text-white'
                : 'bg-gray-200 text-gray-800 hover:bg-gray-300 dark:bg-gray-200 dark:text-gray-900 dark:hover:bg-gray-300'
            }`}
          >
            完全一致
          </button>
        </div>

        <div className="relative">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder={loading ? "記事を読み込み中..." : "記事を検索..."}
              value={searchQuery}
              onChange={handleSearchChange}
              onFocus={() => setShowResults(true)}
              onBlur={() => setTimeout(() => setShowResults(false), 200)}
              disabled={loading}
              className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1DA1F2] focus:border-transparent disabled:bg-gray-100 disabled:cursor-not-allowed"
            />
          </div>
          
          {showResults && searchQuery && (
            <SearchResults 
              results={searchResults} 
              onClose={() => setShowResults(false)} 
            />
          )}
        </div>
        
        {/* ランダム記事ボタン */}
        <div className="mt-4">
          <button
            onClick={handleRandomArticle}
            disabled={loading || articles.length === 0}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white px-4 py-3 rounded-lg hover:from-purple-600 hover:to-pink-600 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            <Shuffle size={18} />
            ランダム記事を読む
          </button>
        </div>
      </div>

      {/* 宣伝枠 */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
          宣伝枠
        </h3>
        <div className="space-y-4">

          {ads.slice(0, adSettings.max_ads).map((ad) => (
            <a
              key={ad.id}
              href={ad.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`block border-2 border-dashed border-gray-300 rounded-lg text-center bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer max-w-full ${
                ad.image ? 'overflow-hidden' : 'p-6'
              }`}
            >
              {ad.image ? (
                <LazyImage
                  src={ad.image}
                  alt={ad.title}
                  className="w-full aspect-video object-cover"
                  placeholder="/article-thumbnail.svg"
                  onError={() => console.log(`広告画像読み込みエラー: ${ad.title}`)}
                />
              ) : (
                <>
                  <ExternalLink className="mx-auto mb-2 text-gray-400" size={24} />
                  <p className="text-sm text-gray-600 font-medium">{ad.title}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {ad.description}
                  </p>
                </>
              )}
            </a>
          ))}
        </div>
        <div className="mt-4 text-center space-y-2">
          <div>
            <a
              href={adSettings.contact_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-[#1DA1F2] hover:text-blue-600 underline"
            >
              {adSettings.contact_text}
            </a>
          </div>
          <div>
            <Link
              to="/Privacy-policy"
              className="text-xs text-[#1DA1F2] hover:text-blue-600 underline"
            >
              プライバシーポリシー
            </Link>
          </div>
        </div>
      </div>
    </aside>
  );
}