// Prueba de carga básica (Actividad 5): 10 usuarios virtuales durante 30
// segundos consultando un pedido existente.
//
// Se crea el pedido una sola vez en setup() para que todos los usuarios
// virtuales consulten un id que sí existe en la base de datos.
import http from 'k6/http';
import { sleep, check } from 'k6';

// BASE_URL se puede sobreescribir con -e BASE_URL=http://host.docker.internal:8080
// cuando se corre dentro de un contenedor Docker en Windows/Mac.
const BASE_URL = __ENV.BASE_URL || 'http://localhost:8080';

export const options = {
  vus: 10,
  duration: '30s',
};

export function setup() {
  const payload = JSON.stringify({ customerId: 'CUS-LOAD', total: 100000 });
  const params = { headers: { 'Content-Type': 'application/json' } };

  const response = http.post(`${BASE_URL}/orders`, payload, params);
  return { orderId: response.json('id') };
}

export default function (data) {
  const response = http.get(`${BASE_URL}/orders/${data.orderId}`);

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);
}
