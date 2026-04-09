import { Link } from 'react-router-dom';
import { useTheme, type Theme } from '@/hooks/useTheme';

export default function Header() {
  const { theme, setTheme } = useTheme();

  const getThemeIcon = (themeValue: Theme) => {
    switch (themeValue) {
      case 'light':
        return '☀️';
      case 'dark':
        return '🌙';
      case 'system':
        return '🖥️';
      default:
        return '🖥️';
    }
  };

  // 追加: ラベル/循環ロジック
  const getThemeLabel = (themeValue: Theme) =>
    themeValue === 'system' ? 'システム' : themeValue === 'light' ? 'ライト' : 'ダーク';

  const getNextTheme = (current: Theme): Theme =>
    current === 'system' ? 'light' : current === 'light' ? 'dark' : 'system';

  const cycleTheme = () => setTheme(getNextTheme(theme));

  return (
    <header className="bg-[#1DA1F2] text-white shadow-lg sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/"
            className="text-2xl md:text-3xl font-bold hover:text-blue-100 transition-colors duration-200"
          >
            ヒカマー新聞
          </Link>

          {/* テーマ切り替え（単一ボタンで循環） */}
          <div className="flex items-center gap-2">
            <div className="flex bg-white/10 rounded-lg p-1">
              <button
                onClick={cycleTheme}
                className="px-3 py-2 rounded-md text-lg font-medium transition-all duration-200 flex items-center justify-center text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/40"
                aria-label={`現在: ${getThemeLabel(theme)}。クリックで${getThemeLabel(getNextTheme(theme))}に切り替え`}
                title={`現在: ${getThemeLabel(theme)}。クリックで${getThemeLabel(getNextTheme(theme))}に切り替え`}
              >
                <span aria-hidden="true">{getThemeIcon(theme)}</span>
                <span className="sr-only">テーマ切替</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}