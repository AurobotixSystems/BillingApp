# Pragadhi Vegetable and Fruit Shop — Billing App

A simple offline billing app for the shop counter. No backend, no database —
everything is saved in the phone/browser's local storage.

## Folder structure

```
pragadhi-vegetable-shop/
├── index.html      → main page (structure)
├── css/
│   └── style.css   → all styling
├── js/
│   └── app.js       → all app logic (items, billing, reports, storage)
└── README.md
```

## Run it in VS Code

1. Open this folder in VS Code: `File → Open Folder…` → select `pragadhi-vegetable-shop`.
2. Install the **Live Server** extension (by Ritwick Dey) from the Extensions panel if you don't have it.
3. Right-click `index.html` in the file explorer → **Open with Live Server**.
4. It opens in your browser at something like `http://127.0.0.1:5500` — resize the browser window narrow (or open dev tools device toolbar) to preview it like a phone.

You don't need Node, npm, or any build step — it's plain HTML/CSS/JS.

## Publish for free on GitHub Pages

1. Create a new GitHub repository and push this whole folder to it.
2. In the repo: **Settings → Pages → Source** → select the `main` branch, root folder → **Save**.
3. Your app goes live at `https://<your-username>.github.io/<repo-name>/`.
4. Open that link on the shop's phone and add it to the home screen for an app-like icon.

## Notes

- All data (items, prices, photos, QR code, sales history) is stored only in that
  one browser's local storage — it won't sync across devices, and clearing
  browser data will erase it. Use **Sales Report → Download Report (CSV)**
  regularly as a backup.
- The starter vegetable list and prices can be edited any time from **Add Item**
  in the app — no code changes needed.
