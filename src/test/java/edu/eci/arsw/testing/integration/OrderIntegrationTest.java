package edu.eci.arsw.testing.integration;

import edu.eci.arsw.testing.dto.CreateOrderRequest;
import edu.eci.arsw.testing.dto.OrderResponse;
import edu.eci.arsw.testing.service.OrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.*;

/**
 * Prueba de integración: levanta el contexto completo de Spring (servicio +
 * repositorio + base de datos H2 en memoria) para validar que las capas
 * trabajan correctamente juntas, sin simular ninguna dependencia.
 */
@SpringBootTest
class OrderIntegrationTest {

    @Autowired
    private OrderService service;

    @Test
    void shouldCreateAndFindOrder() {
        CreateOrderRequest request = new CreateOrderRequest("CUS-99", 250000);

        OrderResponse created = service.createOrder(request);
        OrderResponse found = service.findById(created.id());

        assertEquals(created.id(), found.id());
        assertEquals("CUS-99", found.customerId());
        assertEquals(250000, found.total());
        assertEquals("CREATED", found.status());
    }

    @Test
    void shouldThrowExceptionWhenOrderIsNotPersisted() {
        assertThrows(IllegalArgumentException.class, () -> service.findById("ORD-NO-EXISTE"));
    }
}
