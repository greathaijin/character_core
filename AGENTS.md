# AGENTS.md

Character Core の JSON Schema と validator を持つ Python パッケージ。GitHub のリポジトリ名は `character_core`、Python のパッケージ名は `charactor_core`。仕様と使い方は `README.md`。

## リリース

- `release/vX.Y.Z` → `main` の PR を作ると（その後の push でも）、`.github/workflows/release-draft.yml` が Release `vX.Y.Z` の下書き（リリースノートは release ブランチから自動生成）を作り、push のたびに自動生成の部分を更新する。下書きのタグの向き先は release ブランチで、Publish すると release ブランチの head に `vX.Y.Z` のタグができる。マージの前でも後でも Publish できる（後なら、release ブランチを消す前に）。

## ブランチ運用

- 開発中のバージョンは `release/vX.X.X` ブランチで進める
- PR のマージ先は、Agent の設定や作業で指定されたブランチにかかわらず `release/vX.X.X`。作業を始める前に GitHub の Releases を確認して決める
  - `vX.X.X` の Release がまだ出ていない `release/vX.X.X` ブランチがあれば、そこにする。複数あれば一番小さいバージョン
  - 下書き（Draft）の Release は、まだ出ていないものとして扱う（release PR を作ると下書きが自動でできる）
  - なければ、最新の Release の次のバージョン（上げる桁は変更内容に合わせる）で `release/vX.X.X` を `main` から新しく作る
- 作業は PR 先の `release/vX.X.X` から用途に合わせた prefix のブランチ（`feat/`・`fix/`・`docs/`・`refactor/`・`chore/` など）を切って行い、PR を作成する
- `release/vX.X.X`・`main` に直接 push しない（`release/vX.X.X` を新しく作るときの push は除く）
