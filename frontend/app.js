const API_BASE = "http://localhost:8080";

const customerIdInput = document.querySelector('[data-testid="customer-id"]');
const orderTotalInput = document.querySelector('[data-testid="order-total"]');
const createOrderButton = document.querySelector('[data-testid="create-order"]');
const orderStatusEl = document.querySelector('[data-testid="order-status"]');
const orderErrorEl = document.querySelector('[data-testid="order-error"]');

const searchIdInput = document.querySelector('[data-testid="search-id"]');
const searchOrderButton = document.querySelector('[data-testid="search-order"]');
const searchCustomerEl = document.querySelector('[data-testid="search-customer"]');
const searchStatusEl = document.querySelector('[data-testid="search-status"]');

createOrderButton.addEventListener("click", async () => {
  orderErrorEl.textContent = "";
  orderStatusEl.textContent = "";

  const response = await fetch(`${API_BASE}/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerId: customerIdInput.value,
      total: Number(orderTotalInput.value),
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    orderErrorEl.textContent = data.error || "El pedido no pudo crearse";
    return;
  }

  orderStatusEl.textContent = data.status;
});

searchOrderButton.addEventListener("click", async () => {
  const response = await fetch(`${API_BASE}/orders/${searchIdInput.value}`);
  const data = await response.json();

  if (!response.ok) {
    searchCustomerEl.textContent = "";
    searchStatusEl.textContent = data.error || "Pedido no encontrado";
    return;
  }

  searchCustomerEl.textContent = data.customerId;
  searchStatusEl.textContent = data.status;
});
