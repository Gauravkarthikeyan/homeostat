# Pocket Shop

A tiny client-side shop site with an admin page that publishes new products
straight to GitHub, auto-deployed to GitHub Pages on every push.

- **`public/index.html` / `shop.js` / `styles.css`** — the shop. Products are
  loaded from `public/products.json` and rendered as a grid. Adding items
  keeps a running cart (count + total) in `localStorage`; "Checkout" just
  shows a fake success message, no real payment involved.
- **`public/admin.html` / `admin.js`** — a form to add a new product. On
  submit it reads `public/products.json` from the repo and writes it back
  with the new product appended, using the GitHub REST Contents API
  (`GET`/`PUT` to `api.github.com`) directly from the browser — no backend.
  As soon as the commit succeeds it redirects to the repo's Actions tab so
  you can watch the deploy run.
- **`.github/workflows/deploy.yml`** — on every push to `main` (or manual
  dispatch): a `check` job validates `products.json` and syntax-checks the
  JS files, then a `deploy` job publishes `public/` to GitHub Pages via the
  official Pages Actions.

## One-time setup

1. In the repo: **Settings → Pages → Source: GitHub Actions**.
2. Generate a classic GitHub personal access token with the `repo` scope at
   <https://github.com/settings/tokens>. The admin page will prompt for it
   once and store it in your browser's `localStorage` (key `gh_pat`) — it's
   only ever sent to `api.github.com`.
