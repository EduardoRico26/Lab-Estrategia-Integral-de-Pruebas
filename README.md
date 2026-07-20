# Lab - Estrategia Integral de Pruebas (ARSW)

Nombre: Eduardo Rico Duarte

## Introducción

La idea central de la guía es que **probar un sistema no es solo ver si "funciona"**. Es ir construyendo evidencia, capa por capa, de que el sistema se comporta bien: que la lógica interna es correcta, que la API responde como debe, que las piezas se conectan bien entre sí, que un usuario puede usar la aplicación sin que se rompa, y que aguanta cuando hay varios usuarios usándola al tiempo.

Para practicar esto se construyó una API pequeña de "pedidos" (Order API) con Spring Boot, y sobre ella se armaron las 5 capas de pruebas que pide la guía:

1. Pruebas unitarias (JUnit + Mockito)
2. Pruebas de API (MockMvc)
3. Pruebas de integración (Spring Boot Test)
4. Pruebas end-to-end de frontend (Playwright)
5. Pruebas de carga (k6)

Y por último, todo se conectó a un pipeline de CI/CD con GitHub Actions.

## Estructura del repositorio

```
├── src/main/java/...          -> Backend: API de pedidos en Spring Boot
├── src/test/java/...          -> Pruebas unitarias, de API y de integración
├── frontend/                  -> Página web sencilla (HTML + JS puro) para crear y consultar pedidos
├── frontend-tests/            -> Pruebas E2E con Playwright sobre esa página
├── load-test/                 -> Scripts de prueba de carga con k6
├── .github/workflows/ci.yml   -> Pipeline de CI/CD
├── docs/ACTIVIDADES.md        -> Respuestas escritas de las actividades de análisis (no de código)
└── Guia_Laboratorio_Pruebas_ARSW.pdf -> Guía original del laboratorio
```

## Desarrollo

### 1. El proyecto base (Order API)

Se armó tal cual lo propone la guía: una entidad `Order`, dos DTOs (`CreateOrderRequest` y `OrderResponse`), un `OrderRepository` (Spring Data JPA sobre una base de datos H2 en memoria, para no depender de instalar nada aparte), un `OrderService` con la única regla de negocio del laboratorio (un pedido no puede superar $5.000.000) y un `OrderController` con dos endpoints: `POST /orders` para crear y `GET /orders/{id}` para consultar.

Se agregó también un pequeño detalle que la guía no traía: un manejador de errores (`GlobalExceptionHandler`) que convierte los errores de negocio en respuestas HTTP 400 con un mensaje claro, en lugar de dejar que el servidor responda con un error 500 genérico. Esto se necesitó para que, más adelante, el frontend pudiera mostrarle al usuario un mensaje de error entendible.

### 2. Pruebas unitarias (JUnit + Mockito)

En `OrderServiceTest.java` se probó el `OrderService` **aislado**, simulando el repositorio con Mockito (o sea, sin tocar base de datos real). Se cubren los casos que trae la guía (crear un pedido válido, rechazar uno que supera el límite) y los dos que pedía la **Actividad 1**: que `findById` devuelva el pedido cuando existe, y que lance una excepción cuando no existe.

### 3. Pruebas de API (MockMvc)

En `OrderControllerTest.java` se probó solamente la capa web, simulando el `OrderService`. Se valida que el `POST /orders` responda 201 con el JSON esperado, que rechace una petición inválida con 400, y se agregó la prueba de la **Actividad 2**: el `GET /orders/{id}` responde 200 y trae el `id`, el `customerId` y el `status` correctos.

### 4. Pruebas de integración

En `OrderIntegrationTest.java` se levanta el contexto completo de Spring Boot (servicio + repositorio + base de datos H2 real, aunque en memoria) y se prueba el flujo completo: crear un pedido y luego buscarlo por su id. Esta es la prueba que da más confianza porque no simula nada, todas las piezas están conectadas de verdad.

En el `pom.xml` también se dejaron las dependencias de **Testcontainers** (para PostgreSQL) que menciona la sección 7.1 de la guía, como la extensión opcional para cuando se quiera probar contra una base de datos real en Docker en vez de la H2 en memoria.

### 5. Frontend + pruebas E2E con Playwright

La guía dejaba esta parte como opcional ("proponer o implementar"), pero se decidió **implementarla completa** para poder probar el flujo de punta a punta de verdad. Se construyó una página sencilla en `frontend/` (un solo HTML y un archivo JavaScript, sin frameworks, para mantenerlo simple) con un formulario para crear un pedido y otro para consultarlo, usando los mismos `data-testid` que sugiere la guía.

Con eso se implementaron las 3 pruebas de la **Actividad 4** en `frontend-tests/tests/orders.spec.js`:

- Crear un pedido exitosamente.
- Mostrar un error cuando el total supera el límite permitido.
- Consultar un pedido por su id después de crearlo.

Estas pruebas **sí se ejecutaron** contra el backend real corriendo en `localhost:8080` y la página estática servida en `localhost:5173`, y las 3 pasaron correctamente (ver sección de evidencia más abajo).

### 6. Pruebas de carga con k6

En `load-test/` hay dos scripts:

- `load-test.js`: la prueba básica de la guía (10 usuarios virtuales durante 30 segundos), con una pequeña mejora: primero crea un pedido de prueba y luego todos los usuarios virtuales consultan ese mismo pedido, para que las peticiones tengan sentido (si no, estarían preguntando por un pedido que no existe).
- `load-test-stages.js`: la versión con "stages" (sube a 10, luego a 30, y baja a 0 usuarios) y con umbrales (`thresholds`) de la sección 9.3 de la guía, que exige que menos del 5% de las peticiones fallen y que el 95% responda en menos de 800ms.

Ambos scripts se corrieron con k6 instalado nativamente en Windows contra el backend real en `localhost:8080`, y los dos pasaron sin solicitudes fallidas y con la latencia muy por debajo de los umbrales exigidos (ver evidencia más abajo).

### 7. Pipeline de CI/CD

En `.github/workflows/ci.yml` se armó un pipeline con dos partes, siguiendo la recomendación de la guía de no correr todo en cada commit:

- `backend-tests`: corre en cada push y cada pull request. Ejecuta las pruebas unitarias, de API y de integración con `mvn test`. Esta es la parte rápida que se corre siempre.
- `frontend-e2e`: corre solo en pull requests. Levanta el backend, instala Playwright y corre las pruebas E2E. Esta parte es más lenta, por eso no se corre en cada commit.

Las pruebas de carga con k6 quedaron fuera del pipeline automático a propósito (tal como recomienda la guía), porque son pesadas y están pensadas para correrse manualmente antes de un release, no en cada cambio de código.

### 8. Actividades de análisis (sin código)

La guía también pedía actividades que son de análisis y redacción (Actividad 3, la actividad integradora y la reflexión final). Esas respuestas quedaron en [`docs/ACTIVIDADES.md`](docs/ACTIVIDADES.md), para no mezclar el análisis escrito con el código.

## Evidencia de ejecución

**Backend (unitarias + API + integración):**

![alt text](imagenes/mvntest.png)

**Frontend E2E (Playwright), corridas contra el backend real:**

```
npx playwright test
Running 3 tests using 3 workers
  3 passed (9.6s)
```

Reporte HTML de Playwright con las 3 pruebas pasando:

![Reporte de Playwright](imagenes/testreport.png)

Detalle de cada prueba de la Actividad 4:

![Crear pedido exitosamente](imagenes/crearpedido.png)

![Mostrar error si el total es inválido](imagenes/mostrarerror.png)

![Consultar un pedido por ID](imagenes/consultarpedido.png)

**Prueba de carga (k6):** ejecutada localmente con k6 nativo en Windows, contra el backend real en `localhost:8080`.

`load-test.js` (10 usuarios virtuales, 30 segundos):

![Resultado k6 load-test.js](imagenes/k6loadtests.png)

| Métrica | Valor obtenido |
|---|---|
| Usuarios virtuales (vus) | 10 |
| Duración | 30 s |
| Total de solicitudes (http_reqs) | 301 (9.92 req/s) |
| % de solicitudes fallidas (http_req_failed) | 0.00 % (0 de 301) |
| p(95) de latencia | 5.38 ms |
| ¿Cumplió los thresholds? | Sí (status 200 y response time < 500ms en el 100% de las peticiones) |
| Conclusión técnica | Con 10 VUs el backend responde muy por debajo del límite esperado, sin ninguna falla. |

`load-test-stages.js` (rampa de 1 → 30 → 0 usuarios virtuales, con thresholds de la sección 9.3):

![Resultado k6 load-test-stages.js](imagenes/k6stages.png)

| Métrica | Valor obtenido |
|---|---|
| Usuarios virtuales (vus) | 1 a 30 (máx. 30) |
| Duración | rampa completa (stages) |
| Total de solicitudes (http_reqs) | 1006 (14.33 req/s) |
| % de solicitudes fallidas (http_req_failed) | 0.00 % (0 de 1006) |
| p(95) de latencia | 3.02 ms |
| ¿Cumplió los thresholds? | Sí (< 5% de fallos y p(95) < 800ms, ambos superados con margen) |
| Conclusión técnica | Incluso escalando hasta 30 usuarios concurrentes, la API mantiene 0% de errores y latencias de milisegundos, muy por debajo de los 800ms exigidos. |

## Cómo correr todo localmente

### Backend

```bash
mvn test           # corre las pruebas unitarias, de API y de integración
mvn spring-boot:run # levanta la API en http://localhost:8080
```

### Frontend + pruebas E2E

Con el backend corriendo en el puerto 8080:

```bash
cd frontend-tests
npm install
npx playwright install --with-deps
npm test
npm run test:report   # abre el reporte HTML con el resultado
```

(Internamente, Playwright levanta solo la página estática de `frontend/` en el puerto 5173; el backend hay que tenerlo corriendo aparte).

### Pruebas de carga con k6

Con el backend corriendo en el puerto 8080:


```powershell
winget install k6
k6 run load-test\load-test.js
k6 run load-test\load-test-stages.js
```




## Conclusiones

El aprendizaje principal de este laboratorio es que ninguna prueba por sí sola es suficiente: las unitarias son rápidas pero no ven el conjunto completo, las de integración dan más confianza pero son más lentas, las E2E confirman que el usuario real puede usar el sistema, y las de carga muestran problemas que solo aparecen cuando hay muchas personas usando la aplicación al mismo tiempo. Combinarlas, y automatizarlas en un pipeline, es lo que realmente da evidencia de que un sistema tiene calidad.
