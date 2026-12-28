# 岡北研究室 | OKAKITA LAB

岡山県立大学 デザイン学部 建築学科 岡北研究室のウェブサイト。

静的HTML・CSS・JavaScriptで構成。研究ノートは `journal/`、著作・論文は `publications/`。GitHub Pagesでは main ブランチのルートを公開先に設定。

記事・写真・図版にはそれぞれの著作権・利用条件が適用されます。

## 研究ノートのRSS

公開URL: https://albertiana.github.io/journal/feed.xml

研究ノートの記事一覧を更新すると、コミット時にRSSも自動生成されます。別のPCにリポジトリをクローンした場合は、最初に `git config core.hooksPath .githooks` を実行してください。手動でRSSを再生成する場合は `python3 tools/generate_rss.py` を実行し、変更された `journal/feed.xml` をコミットしてください。記事一覧に掲載された情報のみを使用しています。
