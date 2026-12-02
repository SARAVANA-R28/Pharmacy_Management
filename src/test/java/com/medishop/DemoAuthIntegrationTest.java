package com.medishop;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.medishop.model.CartItem;
import com.medishop.model.Medicine;
import com.medishop.model.User;
import com.medishop.repository.CartItemRepository;
import com.medishop.repository.MedicineRepository;
import com.medishop.repository.UserRepository;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.assertEquals;

@SpringBootTest(properties = "spring.datasource.url=jdbc:h2:mem:medishoptest;DB_CLOSE_DELAY=-1")
@AutoConfigureMockMvc
class DemoAuthIntegrationTest {
    @Autowired
    MockMvc mockMvc;
    @Autowired
    UserRepository users;
    @Autowired
    MedicineRepository medicines;
    @Autowired
    CartItemRepository cartItems;

    @Test
    void adminDemoAccountAuthenticatesThroughApi() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@medishop.local\",\"password\":\"Admin@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void customerDemoAccountAuthenticatesThroughApi() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"demo.customer@medishop.local\",\"password\":\"Customer@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void customerCanRegisterWithoutAnAddress() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"New Demo Customer","email":"new.customer@example.com",
                                "phone":"555-0100","password":"SecureDemo123","confirmPassword":"SecureDemo123"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.role").value("CUSTOMER"))
                .andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void adminCanPublishAnImageProductToTheCustomerCatalog() throws Exception {
        MvcResult login = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@medishop.local\",\"password\":\"Admin@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Matcher tokenMatch = Pattern.compile("\"token\":\"([^\"]+)\"")
                .matcher(login.getResponse().getContentAsString());
        if (!tokenMatch.find()) throw new AssertionError("Login response did not contain a JWT.");

        String image = "data:image/png;base64," + "a".repeat(512);
        String product = """
                {"id":0,"name":"Image catalog product","genericName":"Example ingredient","sellingPrice":49.5,
                "stockQuantity":12,"imageUrl":"%s"}
                """.formatted(image);
        MvcResult created = mockMvc.perform(post("/api/admin/medicines")
                        .header("Authorization", "Bearer " + tokenMatch.group(1))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(product))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value(image))
                .andReturn();

        String id = created.getResponse().getContentAsString().replaceAll(".*\"id\":(\\d+).*", "$1");
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get("/api/medicines/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.imageUrl").value(image));
    }

    @Test
    void customerCanSavePrivateHealthProfileDetails() throws Exception {
        String customerToken = loginToken("demo.customer@medishop.local", "Customer@123");
        mockMvc.perform(put("/api/users/me")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName":"Demo Customer","phone":"9123456780","address":"Demo address",
                                "age":34,"medicalProblems":"Seasonal allergy","regularMedicines":"None"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.age").value(34))
                .andExpect(jsonPath("$.medicalProblems").value("Seasonal allergy"))
                .andExpect(jsonPath("$.regularMedicines").value("None"));

        String adminToken = loginToken("admin@medishop.local", "Admin@123");
        mockMvc.perform(get("/api/admin/customers").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].medicalProblems").doesNotExist())
                .andExpect(jsonPath("$[0].regularMedicines").doesNotExist());
    }

    @Test
    void localTestPaymentCreatesOrderAndDeductsStock() throws Exception {
        String customerToken = loginToken("demo.customer@medishop.local", "Customer@123");
        User customer = users.findByEmailIgnoreCase("demo.customer@medishop.local").orElseThrow();
        Medicine medicine = medicines.findAll().get(0);
        int originalStock = medicine.getStockQuantity();
        CartItem cartItem = new CartItem();
        cartItem.setUser(customer);
        cartItem.setMedicine(medicine);
        cartItem.setQuantity(1);
        cartItems.save(cartItem);

        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"address":"Demo delivery address","prescriptionVerified":true,
                                "paymentMode":"LOCAL_TEST","paymentApproved":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("TEST_PAID"))
                .andExpect(jsonPath("$.paymentReference").value(org.hamcrest.Matchers.startsWith("MEDI_TEST_")));

        org.junit.jupiter.api.Assertions.assertEquals(originalStock - 1,
                medicines.findById(medicine.getId()).orElseThrow().getStockQuantity());
    }

    @Test
    void orderCannotBePlacedWithoutExplicitTestPaymentApproval() throws Exception {
        String customerToken = loginToken("demo.customer@medishop.local", "Customer@123");
        mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"address":"Demo delivery address","paymentMode":"LOCAL_TEST",
                                "paymentApproved":false}
                                """))
                .andExpect(status().isPaymentRequired())
                .andExpect(jsonPath("$.message").value("Test payment was not approved. No order was placed."));
    }

    @Test
    void orderProgressesThroughValidatedStatusesAndCustomerTrackingReflectsEachChange() throws Exception {
        String customerToken = loginToken("demo.customer@medishop.local", "Customer@123");
        String adminToken = loginToken("admin@medishop.local", "Admin@123");
        User customer = users.findByEmailIgnoreCase("demo.customer@medishop.local").orElseThrow();
        Medicine medicine = medicines.findAll().get(0);
        cartItems.deleteByUser(customer);
        CartItem cartItem = new CartItem();
        cartItem.setUser(customer);
        cartItem.setMedicine(medicine);
        cartItem.setQuantity(1);
        cartItems.save(cartItem);

        MvcResult placed = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"address":"Demo delivery address","prescriptionVerified":true,
                                "paymentMode":"LOCAL_TEST","paymentApproved":true}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLACED"))
                .andExpect(jsonPath("$.statusHistory[0].status").value("PLACED"))
                .andReturn();
        String id = placed.getResponse().getContentAsString().replaceAll(".*\"id\":(\\d+).*", "$1");

        mockMvc.perform(put("/api/admin/orders/" + id + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PACKED\"}"))
                .andExpect(status().isBadRequest());

        String[] statuses = {"CONFIRMED", "PACKED", "DISPATCHED", "DELIVERED"};
        for (String nextStatus : statuses) {
            mockMvc.perform(put("/api/admin/orders/" + id + "/status")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"status\":\"" + nextStatus + "\"}"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(nextStatus));
        }

        mockMvc.perform(get("/api/orders/" + id).header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DELIVERED"))
                .andExpect(jsonPath("$.items[0].medicineName").value(medicine.getName()))
                .andExpect(jsonPath("$.statusHistory.length()").value(5));

        mockMvc.perform(get("/api/admin/orders").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].customerName").isNotEmpty())
                .andExpect(jsonPath("$[0].medicalProblems").doesNotExist())
                .andExpect(jsonPath("$[0].regularMedicines").doesNotExist());
    }

    @Test
    void cancellingBeforePackingRestoresInventoryAndMarksTestPaymentRefunded() throws Exception {
        String customerToken = loginToken("demo.customer@medishop.local", "Customer@123");
        String adminToken = loginToken("admin@medishop.local", "Admin@123");
        User customer = users.findByEmailIgnoreCase("demo.customer@medishop.local").orElseThrow();
        Medicine medicine = medicines.findAll().get(0);
        int originalStock = medicine.getStockQuantity();
        cartItems.deleteByUser(customer);
        CartItem cartItem = new CartItem();
        cartItem.setUser(customer);
        cartItem.setMedicine(medicine);
        cartItem.setQuantity(2);
        cartItems.save(cartItem);

        MvcResult placed = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"address":"Demo delivery address","prescriptionVerified":true,
                                "paymentMode":"LOCAL_TEST","paymentApproved":true}
                                """))
                .andExpect(status().isOk())
                .andReturn();
        String id = placed.getResponse().getContentAsString().replaceAll(".*\"id\":(\\d+).*", "$1");
        assertEquals(originalStock - 2, medicines.findById(medicine.getId()).orElseThrow().getStockQuantity());

        mockMvc.perform(put("/api/admin/orders/" + id + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CANCELLED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"))
                .andExpect(jsonPath("$.paymentStatus").value("TEST_REFUNDED"));
        assertEquals(originalStock, medicines.findById(medicine.getId()).orElseThrow().getStockQuantity());
    }

    private String loginToken(String email, String password) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        Matcher matcher = Pattern.compile("\"token\":\"([^\"]+)\"")
                .matcher(result.getResponse().getContentAsString());
        if (!matcher.find()) throw new AssertionError("Login response did not contain a JWT.");
        return matcher.group(1);
    }
}
