package com.medishop.controller;

import com.medishop.model.Category;
import com.medishop.model.Medicine;
import com.medishop.repository.CategoryRepository;
import com.medishop.repository.MedicineRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final MedicineRepository medicines;
    private final CategoryRepository categories;

    public CatalogController(MedicineRepository medicines, CategoryRepository categories) {
        this.medicines = medicines;
        this.categories = categories;
    }

    @GetMapping("/medicines")
    public List<Medicine> all(@RequestParam(required=false) String query,
                              @RequestParam(required=false) Long categoryId) {
        List<Medicine> result = query != null && !query.isBlank()
                ? medicines.search(query.trim())
                : medicines.findAll();
        if (categoryId != null) result = result.stream()
                .filter(m -> m.getCategory() != null && m.getCategory().getId().equals(categoryId)).toList();
        return result;
    }

    @GetMapping("/medicines/{id}")
    public Medicine medicine(@PathVariable Long id) {
        return medicines.findById(id).orElseThrow(() -> new IllegalArgumentException("Medicine not found"));
    }

    @GetMapping("/categories")
    public List<Category> categories() {
        return categories.findAll();
    }
}
