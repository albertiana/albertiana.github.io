# 岡北研究室 | OKAKITA LAB

岡山県立大学 デザイン学部 建築学科 岡北研究室のウェブサイト。

静的HTML・CSS・JavaScriptで構成。研究ノートは `journal/`、著作・論文は `publications/`。GitHub Pagesでは main ブランチのルートを公開先に設定。

記事・写真・図版にはそれぞれの著作権・利用条件が適用されます。

## 研究ノートのRSS

公開URL: https://albertiana.github.io/journal/feed.xml

研究ノートの記事一覧を更新すると、コミット時にRSSも自動生成されます。別のPCにリポジトリをクローンした場合は、最初に `git config core.hooksPath .githooks` を実行してください。手動でRSSを再生成する場合は `python3 tools/generate_rss.py` を実行し、変更された `journal/feed.xml` をコミットしてください。記事一覧に掲載された情報のみを使用しています。


## アクセス解析
Google Analytics 4（研究室サイト専用）。全HTMLページのheadに analytics.css と analytics.js を相対パスで読み込みます。新規ページにも同じ2行を追加してください。閲覧者が明示的に許可するまで Google タグは読み込まれません。設定は各ページ末尾から変更できます。広告用データの収集は無効にしています。

Cloudflare Web Analyticsも併用しています（Cookieを用いない集計）。新しいHTMLページでは、同じCloudflareのbeaconタグを閉じbodyタグの直前に一度だけ追加してください。Google Analyticsの許可・不許可とは独立した計測です。
