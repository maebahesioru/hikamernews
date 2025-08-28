import { useState, useEffect } from 'react';

export type Theme = 'light' | 'dark' | 'system';

export function useTheme() {
  // ローカルストレージの値があればそれを、なければデフォルトで「system」
  const [theme, setThemeState] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('theme') as Theme | null;
    return savedTheme ?? 'system';
  });

  // システムのダークモード設定を取得
  const getSystemPrefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

  // 実際にDOMへ反映
  const applyTheme = (mode: Theme) => {
    const isDark = mode === 'dark' || (mode === 'system' && getSystemPrefersDark());
    // Tailwindのdarkクラス切り替え
    document.documentElement.classList.toggle('dark', isDark);
  };

  useEffect(() => {
    // 初期適用 & 保存
    applyTheme(theme);
    localStorage.setItem('theme', theme);

    // system選択時はOSのテーマ変更を監視
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        applyTheme('system');
      }
    };

    if (media.addEventListener) {
      media.addEventListener('change', handleChange);
    } else {
      // 古いブラウザ対応
      // @ts-ignore
      media.addListener && media.addListener(handleChange);
    }

    return () => {
      if (media.removeEventListener) {
        media.removeEventListener('change', handleChange);
      } else {
        // @ts-ignore
        media.removeListener && media.removeListener(handleChange);
      }
    };
  }, [theme]);

  // UIから直接モードを設定
  const setTheme = (mode: Theme) => {
    setThemeState(mode);
  };

  // 既存のトグルも維持（light <-> dark）。systemの時はシステムの現在値に従って反転
  const toggleTheme = () => {
    const currentDark = theme === 'dark' || (theme === 'system' && getSystemPrefersDark());
    setThemeState(currentDark ? 'light' : 'dark');
  };

  const isDark = theme === 'dark' || (theme === 'system' && getSystemPrefersDark());

  return {
    theme,
    setTheme,
    toggleTheme,
    isDark,
  };
}