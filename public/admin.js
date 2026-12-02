const OWNER = "Gauravkarthikeyan";
const REPO = "homeostat";
const FILE_PATH = "public/products.json";
const API_URL = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE_PATH}`;
const ACTIONS_URL = `https://github.com/${OWNER}/${REPO}/actions`;
const PAT_KEY = "gh_pat";

const form = document.getElementById("product-form");
const statusEl = document.getElementById("admin-status");

function getToken() {
  let token = localStorage.getItem(PAT_KEY);
  if (!token) {
    token = window.prompt(
      "Enter a GitHub personal access token with 'repo' contents write scope.\nIt will be saved in this browser only and sent only to api.github.com."
    );
    if (token) localStorage.setItem(PAT_KEY, token.trim());
  }
  return token ? token.trim() : null;
}

function base64EncodeUtf8(str) {
  return btoa(unescape(encodeURIComponent(str)));
}

function base64DecodeUtf8(str) {
  return decodeURIComponent(escape(atob(str)));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = document.getElementById("product-name").value.trim();
  const price = parseFloat(document.getElementById("product-price").value);
  const emoji = document.getElementById("product-emoji").value.trim();

  if (!name || Number.isNaN(price) || !emoji) {
    statusEl.textContent = "Please fill out all fields.";
    return;
  }

  const token = getToken();
  if (!token) {
    statusEl.textContent = "A GitHub token is required to publish.";
    return;
  }

  statusEl.textContent = "Reading current products.json…";

  try {
    const getRes = await fetch(API_URL, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
      },
    });

    if (!getRes.ok) {
      throw new Error(`Failed to read products.json (${getRes.status})`);
    }

    const getData = await getRes.json();
    const products = JSON.parse(base64DecodeUtf8(getData.content));
    const nextId = products.reduce((max, p) => Math.max(max, p.id), 0) + 1;

    products.push({ id: nextId, name, price, emoji });

    statusEl.textContent = "Committing to GitHub…";

    const putRes = await fetch(API_URL, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message: "Add product via admin",
        content: base64EncodeUtf8(JSON.stringify(products, null, 2) + "\n"),
        sha: getData.sha,
      }),
    });

    if (!putRes.ok) {
      const errBody = await putRes.json().catch(() => ({}));
      throw new Error(errBody.message || `Commit failed (${putRes.status})`);
    }

    statusEl.textContent = "Published! Redirecting to the deploy run…";
    window.location.href = ACTIONS_URL;
  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
  }
});
