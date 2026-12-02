# Pocket Shop

A tiny client-side shop site with an admin page that publishes new products
straight to GitHub, auto-deployed to GitHub Pages on every push.

- **`public/index.html` / `shop.js` / `styles.css`** — the shop. Products are
  loaded from `public/products.json` and rendered as a grid. Adding items
  keeps a running cart (count + total) in `localStorage`; "Checkout" just
  shows a fake success message, no real payment involved.
- **`public/admin.html` / `admin.js`** — a form to add a new product. On
  submit it POSTs to a local admin server (`scripts/admin-server.js`),
  which appends the product to `public/products.json`, commits, and
  pushes to `main` using the git credentials already configured on this
  machine — no GitHub token involved. As soon as the push succeeds it
  redirects to the repo's Actions tab so you can watch the deploy run.
- **`.github/workflows/deploy.yml`** — on every push to `main` (or manual
  dispatch): a `check` job validates `products.json` and syntax-checks the
  JS files, then a `deploy` job publishes `public/` to GitHub Pages via the
  official Pages Actions.

## Adding a product

Run `./start` — it launches the local admin server, waits for it to come
up, and opens `http://localhost:5173/admin.html` in your browser. Fill out
the form and hit **Publish**; it commits and pushes `products.json` for
you, which triggers the GitHub Actions deploy, and you'll be redirected
straight to the Actions tab. Press `Ctrl+C` in the terminal to stop the
server when you're done.

(`npm run admin` starts just the server without opening a browser tab, if
you'd rather do that.)
