// Prueba de carga con etapas (stages) y umbrales (thresholds).
// Sube gradualmente hasta 30 usuarios virtuales, se mantiene y luego baja,
// creando pedidos nuevos en cada iteración (POST /orders).
import http from 'k6/http';
import { sleep, check } from 'k6';

// BASE_URL se puede sobreescribir con -e BASE_URL=http://host.docker.internal:8080
// cuando se corre dentro de un contenedor Docker en Windows/Mac.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const options = {
  stages: [
    { duration: '20s', target: 10 },
    { duration: '30s', target: 30 },
    { duration: '20s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<800'],
  },
};

export default function () {
  const payload = JSON.stringify({
    customerId: `CUS-${__VU}`,
    total: 120000,
  });

  const params = {
    headers: { 'Content-Type': 'application/json' },
  };

  const response = http.post(`${BASE_URL}/orders`, payload, params);

  check(response, {
    'created': (r) => r.status === 201,
    'duration < 800ms': (r) => r.timings.duration < 800,
  });

  sleep(1);
}
