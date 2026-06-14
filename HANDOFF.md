# R-World Engine HANDOFF

## 現状

Version 0.1 のブラウザMVPを追加しました。依存管理は増やさず、`index.html` から Babylon.js CDN と `src/main.js` を読み込む静的構成です。

GitHub Pages:

- https://nanasisan12345-ops.github.io/R-World-Engine/

## 主要ファイル

- `index.html`: 画面構造、タイトル画面、HUD、ミニマップ
- `styles.css`: UIと全画面キャンバスのスタイル
- `src/main.js`: Babylon.js 初期化、modeConfig、地形生成、チャンク管理、プレイヤー操作
- `run.bat`: ローカルHTTPサーバー起動用
- `README.md`: 起動方法と操作

## 実装メモ

- 描画エンジンは WebGPU を試し、失敗時に WebGL2 へフォールバックします。
- 地形は Seed 付き Perlin Noise で生成します。
- チャンクはプレイヤー周辺のみ保持し、遠方は破棄します。
- 近距離チャンクは高分割、遠距離チャンクは低分割の簡易LODです。
- Babylon.js の標準フラスタムカリングに加えて、チャンクと大型構造物に楽観的Occlusion設定を付けています。
- 草、木、岩は InstancedMesh で配置しています。

## 未実装

- IndexedDB 保存
- 本格的な洞窟、河川、天候
- 生物、NPC、クエスト、会話
- MODシステム、マルチプレイ

## 確認方法

`run.bat` を起動し、`http://127.0.0.1:8088/` でタイトル画面からワールドを開始してください。
