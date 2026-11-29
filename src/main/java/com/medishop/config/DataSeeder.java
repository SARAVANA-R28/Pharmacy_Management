package com.medishop.config;

import com.medishop.model.Category;
import com.medishop.model.Medicine;
import com.medishop.model.Role;
import com.medishop.model.User;
import com.medishop.repository.CategoryRepository;
import com.medishop.repository.MedicineRepository;
import com.medishop.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;

@Configuration
public class DataSeeder {
    @Value("${app.demo.enabled:true}")
    private boolean demoEnabled;

    @Value("${app.admin.email:}")
    private String adminEmail;

    @Value("${app.admin.password:}")
    private String adminPassword;

    @Bean
    CommandLineRunner seed(UserRepository users, CategoryRepository categories,
                           MedicineRepository medicines, PasswordEncoder encoder) {
        return args -> {
            if (demoEnabled) seedDemoAccounts(users, encoder);
            else seedProductionAdmin(users, encoder);

            if (categories.count() == 0) {
                seedCatalog(categories, medicines);
            }
        };
    }

    private void seedDemoAccounts(UserRepository users, PasswordEncoder encoder) {
        if (users.findByEmailIgnoreCase("admin@medishop.local").isEmpty()) {
            User admin = new User();
            admin.setFullName("MediShop Administrator");
            admin.setEmail("admin@medishop.local");
            admin.setPhone("+91 98765 43210");
            admin.setAddress("MediShop Central Pharmacy");
            admin.setPassword(encoder.encode("Admin@123"));
            admin.setRole(Role.ADMIN);
            admin.setEnabled(true);
            users.save(admin);
        }
        if (users.findByEmailIgnoreCase("demo.customer@medishop.local").isEmpty()) {
            User customer = new User();
            customer.setFullName("Demo Customer");
            customer.setEmail("demo.customer@medishop.local");
            customer.setPhone("+91 91234 56780");
            customer.setAddress("Test Delivery Address");
            customer.setPassword(encoder.encode("Customer@123"));
            customer.setRole(Role.CUSTOMER);
            customer.setEnabled(true);
            users.save(customer);
        }
    }

    private void seedProductionAdmin(UserRepository users, PasswordEncoder encoder) {
        boolean adminExists = users.findAll().stream().anyMatch(user -> user.getRole() == Role.ADMIN);
        if (adminExists) return;
        if (adminEmail.isBlank() || adminPassword.length() < 16) {
            throw new IllegalStateException(
                    "Set APP_ADMIN_EMAIL and a unique APP_ADMIN_PASSWORD of at least 16 characters before first production startup.");
        }
        if (users.existsByEmailIgnoreCase(adminEmail.trim())) {
            throw new IllegalStateException("APP_ADMIN_EMAIL already belongs to a non-admin account.");
        }

        User admin = new User();
        admin.setFullName("MediShop Administrator");
        admin.setEmail(adminEmail.trim().toLowerCase());
        admin.setPassword(encoder.encode(adminPassword));
        admin.setRole(Role.ADMIN);
        admin.setEnabled(true);
        users.save(admin);
    }

    private void seedCatalog(CategoryRepository categories, MedicineRepository medicines) {
        String[] names = {"Pain Relief", "Cold & Flu", "Antibiotics", "Vitamins", "Digestive Care", "First Aid"};
        for (String name : names) {
            Category category = new Category();
            category.setName(name);
            categories.save(category);
        }
        Category pain = categories.findAll().stream().filter(c -> c.getName().equals("Pain Relief")).findFirst().orElseThrow();
        Category cold = categories.findAll().stream().filter(c -> c.getName().equals("Cold & Flu")).findFirst().orElseThrow();
        Category vitamins = categories.findAll().stream().filter(c -> c.getName().equals("Vitamins")).findFirst().orElseThrow();
        Category digestive = categories.findAll().stream().filter(c -> c.getName().equals("Digestive Care")).findFirst().orElseThrow();

        addMedicine(medicines, "Paracetamol 500mg", "Acetaminophen", pain, "PCT-500", 18, 25, 120, false);
        addMedicine(medicines, "Ibuprofen 200mg", "Ibuprofen", pain, "IBU-200", 32, 45, 80, false);
        addMedicine(medicines, "Cetirizine 10mg", "Cetirizine Hydrochloride", cold, "CTZ-10", 24, 38, 95, false);
        addMedicine(medicines, "Vitamin C Tablets", "Ascorbic Acid", vitamins, "VTC-100", 85, 120, 150, false);
        addMedicine(medicines, "Omeprazole 20mg", "Omeprazole", digestive, "OMP-20", 48, 72, 60, true);
    }

    private void addMedicine(MedicineRepository medicines, String name, String generic, Category category,
                             String batch, double purchase, double selling, int stock, boolean prescription) {
        Medicine medicine = new Medicine();
        medicine.setName(name);
        medicine.setGenericName(generic);
        medicine.setCategory(category);
        medicine.setPurchasePrice(BigDecimal.valueOf(purchase));
        medicine.setSellingPrice(BigDecimal.valueOf(selling));
        medicine.setBatchNumber(batch);
        medicine.setManufacturingDate(LocalDate.now().minusMonths(8));
        medicine.setExpiryDate(LocalDate.now().plusMonths(18));
        medicine.setStockQuantity(stock);
        medicine.setPrescriptionRequired(prescription);
        medicines.save(medicine);
    }
}
