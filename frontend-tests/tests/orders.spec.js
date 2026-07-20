// Actividad 4 de la guía: tres pruebas E2E sobre el flujo de pedidos.
// Requieren el backend Spring Boot corriendo en http://localhost:8080
// (ver README, sección "Cómo ejecutar las pruebas de frontend").

const { test, expect } = require('@playwright/test');

test.describe('Flujo de pedidos', () => {

  test('crear pedido exitosamente', async ({ page }) => {
    // Flujo: el usuario diligencia cliente y total válidos y presiona "Crear pedido".
    // Datos de entrada: customerId = "CUS-01", total = 120000.
    // Resultado esperado: el estado mostrado es "CREATED".
    await page.goto('/');

    await page.fill('[data-testid="customer-id"]', 'CUS-01');
    await page.fill('[data-testid="order-total"]', '120000');
    await page.click('[data-testid="create-order"]');

    await expect(page.locator('[data-testid="order-status"]')).toContainText('CREATED');
  });

  test('mostrar error si el total es inválido', async ({ page }) => {
    // Flujo: el usuario ingresa un total que supera el máximo permitido por el negocio.
    // Datos de entrada: customerId = "CUS-02", total = 6000000 (> 5.000.000 permitido).
    // Resultado esperado: se muestra un mensaje de error y no se crea el pedido.
    await page.goto('/');

    await page.fill('[data-testid="customer-id"]', 'CUS-02');
    await page.fill('[data-testid="order-total"]', '6000000');
    await page.click('[data-testid="create-order"]');

    await expect(page.locator('[data-testid="order-error"]')).not.toBeEmpty();
    await expect(page.locator('[data-testid="order-status"]')).toBeEmpty();
  });

  test('consultar un pedido por ID', async ({ page }) => {
    // Flujo: primero se crea un pedido y luego se busca por el id devuelto.
    // Datos de entrada: customerId = "CUS-03", total = 50000.
    // Resultado esperado: la búsqueda muestra el mismo cliente y estado "CREATED".
    await page.goto('/');

    await page.fill('[data-testid="customer-id"]', 'CUS-03');
    await page.fill('[data-testid="order-total"]', '50000');

    const responsePromise = page.waitForResponse(resp => resp.url().includes('/orders') && resp.request().method() === 'POST');
    await page.click('[data-testid="create-order"]');
    const response = await responsePromise;
    const body = await response.json();

    await expect(page.locator('[data-testid="order-status"]')).toContainText('CREATED');

    await page.fill('[data-testid="search-id"]', body.id);
    await page.click('[data-testid="search-order"]');

    await expect(page.locator('[data-testid="search-customer"]')).toContainText('CUS-03');
    await expect(page.locator('[data-testid="search-status"]')).toContainText('CREATED');
  });
});
