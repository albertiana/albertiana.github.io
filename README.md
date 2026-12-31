# 岡北研究室 | OKAKITA LAB

岡山県立大学 デザイン学部 建築学科 岡北研究室のウェブサイト。

静的HTML・CSS・JavaScriptで構成。研究ノートは `journal/`、著作・論文は `publications/`。GitHub Pagesでは main ブランチのルートを公開先に設定。

記事・写真・図版にはそれぞれの著作権・利用条件が適用されます。

## 研究ノートのRSS

公開URL: https://albertiana.github.io/journal/feed.xml

研究ノートの記事一覧を更新すると、コミット時にRSSも自動生成されます。別のPCにリポジトリをクローンした場合は、最初に `git config core.hooksPath .githooks` を実行してください。手動でRSSを再生成する場合は `python3 tools/generate_rss.py` を実行し、変更された `journal/feed.xml` をコミットしてください。記事一覧に掲載された情報のみを使用しています。


## アクセス解析・最終更新日
Cloudflare Web Analyticsのみで、Cookieを使わずに閲覧状況を集計します。新しい通常HTMLページにはCloudflareのbeaconタグを閉じbodyの直前に一度だけ追加してください（404は計測対象外）。Google Analyticsのタグ・設定画面は研究室サイトで使用しません。

すべてのページの末尾にはアクセス解析の短い説明とサイト最終更新日を表示します。既存ページと同じsite-meta、site-footer.css、site-footer.jsを使用してください。サイト最終更新日は公開用データ変更時にコミットフックで日本時間の日付に自動更新されます。手動更新は `python3 tools/update_footer_date.py` を実行してください。

## スマートフォンの日本語組版
日本語のHTMLページでは mobile-wrap.css と mobile-wrap.js を相対パスで読み込みます。Intl.Segmenter を利用し、狭い画面で単語・助詞などの意味のまとまりを優先した折り返しにします。本文やリンクの文字列は変更しません。

## 研究ノートの編集画面
専用URL: https://okakita-journal-editor.ikko0707.workers.dev/

GitHubで岡北本人のアカウントを認証し、記事のタイトル・本文・図版キャプションを修正できます。公開時は記事本体・研究ノート一覧・検索データ・RSS・関連リンク・最終更新日が一つのGitコミットで更新されます。専用GitHub Appの権限は研究室リポジトリのContentsのみ（Metadataは必須の読み取り）。Cloudflare Workerのシークレットはリポジトリに含めないでください。

PC側でサイトを更新する前には `git fetch origin main` と `git pull --ff-only` でWeb編集のコミットを取り込んでください。研究ノートや関連リンクを追加した場合は `python3 tools/generate_editor_references.py` を実行し、`journal/editor/references.json` もコミットしてください。Worker本体のソースは `tools/journal-editor-worker.mjs` です。

研究ノートの編集画面では任意の一覧用紹介文（300文字以内）を指定できます。空欄は本文の自動抜粋です。紹介文は記事HTML内の `meta[name="journal-intro"]` に保存し、一覧・トップ（掲載されている場合）・RSS・記事共有用メタデータへ同期します。本文そのものは変更しません。
