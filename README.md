# ヒカマー新聞

ヒカマー向けのネットニュース静的サイト。Yahoo!ニュースやライブドアニュースを参考にしたレスポンシブデザインで、React & TypeScriptで構築されています。

## 🚀 特徴

- **レスポンシブデザイン**: スマートフォン・タブレット・PC対応
- **高速検索**: Fuse.jsによるあいまい検索・完全一致検索
- **Markdown記事管理**: Frontmatter CMS対応
- **静的サイト生成**: GitHub Pagesで高速配信
- **モダンUI**: TailwindCSSとNoto Sans JPフォント使用

## 🛠️ 技術スタック

- **フロントエンド**: React 18 + TypeScript
- **ビルドツール**: Vite
- **スタイリング**: TailwindCSS
- **ルーティング**: React Router DOM
- **検索機能**: Fuse.js
- **Markdown処理**: React Markdown + Remark GFM
- **デプロイ**: GitHub Pages + GitHub Actions

## 📦 セットアップ

### 前提条件
- Node.js 20.x以上
- npm または pnpm

### インストール

```bash
# リポジトリをクローン
git clone https://github.com/your-username/hikamernews.git
cd hikamernews

# 依存関係をインストール
npm install

# 開発サーバーを起動
npm run dev
```

### 利用可能なスクリプト

```bash
# 開発サーバー起動
npm run dev

# プロダクションビルド
npm run build

# ビルド結果をプレビュー
npm run preview

# TypeScriptチェック
npm run check

# ESLintチェック
npm run lint
```

## 📁 プロジェクト構造

```
src/
├── components/          # 再利用可能なコンポーネント
│   ├── Header.tsx      # ヘッダーコンポーネント
│   ├── Footer.tsx      # フッターコンポーネント
│   ├── LeftSidebar.tsx # 左サイドバー（ソーシャルリンク）
│   ├── RightSidebar.tsx# 右サイドバー（検索・広告）
│   ├── Layout.tsx      # 共通レイアウト
│   ├── ArticleCard.tsx # 記事カード
│   └── Pagination.tsx  # ページネーション
├── pages/              # ページコンポーネント
│   ├── Home.tsx        # メインページ
│   └── ArticleDetail.tsx# 記事詳細ページ
├── utils/              # ユーティリティ関数
│   └── articles.ts     # 記事データ管理
├── data/               # データファイル
│   └── articles/       # Markdownファイル
└── hooks/              # カスタムフック
```

## 🎨 デザインシステム

### カラーパレット
- **プライマリ**: #1DA1F2 (Xブルー)
- **セカンダリ**: #657786 (グレー)
- **背景**: #F9FAFB (ライトグレー)

### タイポグラフィ
- **フォント**: Noto Sans JP
- **見出し**: 16-24px, font-weight: 700
- **本文**: 14-16px, font-weight: 400

## 📝 記事の追加方法

1. `src/data/articles/` ディレクトリに新しいMarkdownファイルを作成
2. Frontmatterを含む記事を作成:

```markdown
---
title: "記事タイトル"
date: "2024-01-15"
author: "著者名"
category: "カテゴリ"
tags: ["タグ1", "タグ2"]
excerpt: "記事の要約..."
---

# 記事本文

記事の内容をここに記述します。
```

3. `src/utils/articles.ts` のsampleArticles配列に記事データを追加

## 🚀 デプロイ

### GitHub Pagesへの自動デプロイ

1. GitHubリポジトリを作成
2. コードをプッシュ
3. GitHub Actionsが自動的にビルド・デプロイを実行
4. `Settings > Pages` でソースを「GitHub Actions」に設定

### 手動ビルド

```bash
# プロダクションビルド
npm run build

# distフォルダの内容をWebサーバーにアップロード
```

## 🔧 カスタマイズ

### サイト名の変更
- `src/components/Header.tsx`
- `src/components/Footer.tsx`
- `index.html` の `<title>` タグ

### ソーシャルリンクの変更
- `src/components/LeftSidebar.tsx`
- `src/components/Footer.tsx`

### 検索機能の調整
- `src/components/RightSidebar.tsx` のFuse.js設定

## 📄 ライセンス

MIT License

## 🤝 コントリビューション

1. このリポジトリをフォーク
2. フィーチャーブランチを作成 (`git checkout -b feature/amazing-feature`)
3. 変更をコミット (`git commit -m 'Add some amazing feature'`)
4. ブランチにプッシュ (`git push origin feature/amazing-feature`)
5. プルリクエストを作成

## 📞 お問い合わせ

- **X (Twitter)**: [@hikamersnews](https://x.com/hikamersnews)
- **Wiki**: [ヒカマーWiki](https://w.atwiki.jp/hikamerwiki/)

---

**ヒカマー新聞** - ヒカマー界の最新情報をお届けします
