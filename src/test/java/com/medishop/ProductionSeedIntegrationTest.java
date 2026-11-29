package com.medishop;

import com.medishop.model.Role;
import com.medishop.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(properties = {
        "spring.datasource.url=jdbc:h2:mem:medishopprodseed;DB_CLOSE_DELAY=-1",
        "app.demo.enabled=false",
        "app.admin.email=owner@example.com",
        "app.admin.password=UniqueProductionTestPassword123!"
})
class ProductionSeedIntegrationTest {
    @Autowired
    UserRepository users;

    @Test
    void productionSeedCreatesConfiguredAdminWithoutSharedDemoAccounts() {
        var admin = users.findByEmailIgnoreCase("owner@example.com");

        assertTrue(admin.isPresent());
        assertEquals(Role.ADMIN, admin.get().getRole());
        assertFalse(users.existsByEmailIgnoreCase("admin@medishop.local"));
        assertFalse(users.existsByEmailIgnoreCase("demo.customer@medishop.local"));
    }
}
