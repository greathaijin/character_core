# AGENTS.md

Character Core の JSON Schema と validator を持つ Python パッケージ。GitHub のリポジトリ名は `character_core`、Python のパッケージ名は `charactor_core`。仕様と使い方は `README.md`。

## ブランチ運用

- 開発中のバージョンは `release/vX.X.X` ブランチで進める
- 作業は用途に合わせた prefix のブランチ（`feat/`・`fix/`・`docs/`・`refactor/`・`chore/` など）を切って行い、PR を作成する
- PR のマージ先は作業で指定されたブランチ。指定されたブランチが `release/vX.X.X` 以外なら、PR を作る前に確認する
- `release/vX.X.X`・`main` に直接 push しない
