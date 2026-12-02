const ACTIONS_URL = "https://github.com/Gauravkarthikeyan/homeostat/actions";

const form = document.getElementById("product-form");
const statusEl = document.getElementById("admin-status");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = document.getElementById("product-name").value.trim();
  const price = parseFloat(document.getElementById("product-price").value);
  const emoji = document.getElementById("product-emoji").value.trim();

  if (!name || Number.isNaN(price) || !emoji) {
    statusEl.textContent = "Please fill out all fields.";
    return;
  }

  statusEl.textContent = "Committing and pushing…";

  try {
    const res = await fetch("/api/add-product", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, price, emoji }),
    });

    const data = await res.json();

    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }

    statusEl.textContent = "Published! Redirecting to the deploy run…";
    window.location.href = ACTIONS_URL;
  } catch (err) {
    statusEl.textContent = `Error: ${err.message}`;
  }
});
