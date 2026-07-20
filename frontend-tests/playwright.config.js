// @ts-check
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  // Sirve la carpeta ../frontend como sitio estático antes de correr las pruebas.
  // El backend (Spring Boot, puerto 8080) debe estar corriendo aparte con `mvn spring-boot:run`.
  webServer: {
    command: 'npx http-server ../frontend -p 5173',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
