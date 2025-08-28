import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import Layout from '@/components/Layout';

export default function PrivacyPolicy() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* ヘッダー */}
        <div className="mb-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[#1DA1F2] hover:text-blue-600 transition-colors mb-4"
          >
            <ArrowLeft size={20} />
            <span>トップページに戻る</span>
          </Link>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">プライバシーポリシー</h1>
          <p className="text-gray-600">制定日：2025年7月31日</p>
        </div>

        {/* プライバシーポリシー本文 */}
        <div className="bg-white rounded-lg shadow-md p-8 space-y-8">
          {/* 情報収集について */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              情報収集について
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                記事ネタの情報収集については、Yahooリアルタイム検索とPythonを使用して情報収集を行っています。
              </p>
              <div>
                <h3 className="font-semibold mb-2">収集内容</h3>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>ツイートURL</li>
                  <li>投稿時間</li>
                  <li>ユーザーID</li>
                  <li>アカウント名</li>
                  <li>ツイート本文</li>
                  <li>誰に対してメンションしたか（リプライの場合）</li>
                </ul>
                <p className="mt-2 text-sm text-gray-600">
                  ※上記以外の情報は収集していません。
                </p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">収集対象</h3>
                <p>
                  収集対象は
                  <a
                    href="https://x.com/i/lists/1942824373314064733"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#1DA1F2] hover:underline inline-flex items-center gap-1"
                  >
                    ヒカマーWikiリスト
                    <ExternalLink size={14} />
                  </a>
                  に所属している公開アカウントのツイートのみです。
                </p>
                <ul className="list-disc list-inside space-y-1 ml-4 mt-2">
                  <li>ヒカマーWikiリストに所属していても、非公開アカウントのツイートは収集されません</li>
                  <li>稀にYahooリアルタイム検索に引っかからないアカウントがあります</li>
                </ul>
              </div>
            </div>
          </section>

          {/* AI生成について */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              AI生成について
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                ニュース記事の本文については、AI（Gemini 2.5 Pro・Google AI Studio）を使って生成しています。
              </p>
              <p>
                Google AI Studioについての情報の取り扱いについては、
                <a
                  href="https://ai.google.dev/gemini-api/terms?hl=ja"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1DA1F2] hover:underline inline-flex items-center gap-1"
                >
                  こちらのプライバシーポリシー
                  <ExternalLink size={14} />
                </a>
                をご確認ください。
              </p>
            </div>
          </section>

          {/* データの取り扱い */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              データの取り扱い
            </h2>
            <div className="space-y-4 text-gray-700">
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>収集したツイートは基本的にニュース記事作成以外には使用しません</li>
                <li>その日収集したツイートは翌日のニュース更新時に破棄しています</li>
              </ul>
            </div>
          </section>

          {/* お問い合わせ */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              お問い合わせ
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                以下の場合は、
                <a
                  href="https://x.com/hikamersnews"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1DA1F2] hover:underline inline-flex items-center gap-1"
                >
                  ヒカマー新聞Xアカウント
                  <ExternalLink size={14} />
                </a>
                のDMまでお問い合わせください：
              </p>
              <ul className="list-disc list-inside space-y-1 ml-4">
                <li>あなたのツイートがAIに読み込まれたくない場合</li>
                <li>情報収集されたくない場合</li>
                <li>ヒカマーWikiリストに追加されたくない場合</li>
                <li>記事を修正してほしい場合</li>
              </ul>
            </div>
          </section>

          {/* ポリシーの更新 */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              ポリシーの更新
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                このプライバシーポリシーが更新された場合は、
                <a
                  href="https://x.com/hikamersnews"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1DA1F2] hover:underline inline-flex items-center gap-1"
                >
                  ヒカマー新聞Xアカウント
                  <ExternalLink size={14} />
                </a>
                にて告知いたします。改定後に継続してご利用いただいた場合は、新しいポリシーに同意いただいたものとみなします。
              </p>
            </div>
          </section>

          {/* 免責事項 */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              免責事項
            </h2>
            <div className="space-y-4 text-gray-700">
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>外部リンク先で生じたトラブルへの責任は負いません</li>
                <li>記事内容の正確性・完全性を保証いたしません。AI生成コンテンツのため誤情報が含まれる可能性があります。あくまでエンターテイメントとしてお楽しみください</li>
                <li>使用サービス・ツール（X/Yahooリアルタイム検索/Google AI Studio）の仕様変更により更新が停止する可能性があります</li>
                <li>当サイトの利用によって生じたいかなる損害についても責任を負いかねます</li>
              </ul>
            </div>
          </section>

          {/* 広告について */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              広告について
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                当サイトではオリジナルの広告を設置しています。Google AdSenseなどの広告サービスは使用していません。
              </p>
            </div>
          </section>

          {/* 準拠法・管轄裁判所 */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              準拠法・管轄裁判所
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                当プライバシーポリシーおよび当サイトの利用に関する紛争については、日本法を準拠法とし、運営者の所在地を管轄する裁判所を第一審の専属的合意管轄裁判所とします。
              </p>
            </div>
          </section>

          {/* 運営者情報 */}
          <section>
            <h2 className="text-xl font-bold text-gray-800 mb-4 border-b-2 border-[#1DA1F2] pb-2">
              運営者情報
            </h2>
            <div className="space-y-4 text-gray-700">
              <p>
                ヒカマー新聞Webサイト運営者：
                <a
                  href="https://x.com/maebahesioru2"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1DA1F2] hover:underline inline-flex items-center gap-1"
                >
                  十字架
                  <ExternalLink size={14} />
                </a>
              </p>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}