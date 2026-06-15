# 慶應 合格システム — スマホ版セットアップ

スマホのホーム画面アプリとして使えるようにする手順。
**Supabase不要・環境変数不要。** GitHubとVercelに上げるだけ。
データはスマホ内（localStorage）に自動保存される。

---

## 🚀 デプロイ手順（約10分）

### STEP 1: GitHubにアップ（3分）

```bash
# 解凍したフォルダの中で
cd keio-mobile
git init
git add .
git commit -m "initial"

# GitHubで新リポジトリを作成（例: keio-mobile）してから:
git remote add origin https://github.com/あなたのID/keio-mobile.git
git branch -M main
git push -u origin main
```

### STEP 2: Vercelでデプロイ（3分）

1. https://vercel.com にGitHubでログイン
2. 「Add New」→「Project」→ keio-mobile リポジトリを選択
3. **環境変数は何も設定不要**。そのまま「Deploy」
4. 完了！ `https://keio-mobile-xxxx.vercel.app` のようなURLが出る

### STEP 3: スマホのホーム画面に追加（1分）

**iPhone (Safari):**
1. 上のURLをSafariで開く
2. 共有ボタン（□に↑）をタップ
3. 「ホーム画面に追加」→「追加」
→ ホーム画面に「慶」アイコンが出る。タップでフルスクリーン起動。

**Android (Chrome):**
1. URLをChromeで開く
2. メニュー（⋮）→「ホーム画面に追加」

---

## 📝 データについて

- 全記録はそのスマホの中（localStorage）に保存される
- アプリを閉じても、スマホを再起動してもデータは残る
- **注意**: Safariの「履歴とWebサイトデータを消去」をすると消える。
  大事な時期は消さないように。
- PCとスマホでデータは共有されない（スマホ1台で完結する設計）

## 🔧 変更したい時

このチャットで「○○変えて」と言えば修正版を出す。
それを `components/KeioApp.js` に貼り替えて `git push` すれば
Vercelが自動で再デプロイ（30秒ほどで反映）。

## 📁 ファイル構成

```
keio-mobile/
├── app/
│   ├── layout.js      ← PWA・モバイル設定
│   ├── page.js        ← エントリー
│   └── globals.css
├── components/
│   └── KeioApp.js     ← ★アプリ本体（v5と同じ中身）
├── public/
│   ├── manifest.json  ← ホーム画面追加用
│   ├── icon-192.png
│   └── icon-512.png
├── next.config.js
├── jsconfig.json
└── package.json
```

ビルド確認済み（`npm run build` 成功）。そのままデプロイでOK。
