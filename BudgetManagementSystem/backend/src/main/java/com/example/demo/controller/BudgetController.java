package com.example.demo.controller;

import com.example.demo.model.Budget;
import com.example.demo.model.Category;
import com.example.demo.service.BudgetService;
import com.example.demo.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:3000")
public class BudgetController {

    @Autowired
    private BudgetService budgetService;

    @Autowired
    private CategoryRepository categoryRepository;

    /**
     * Endpoint: GET /api/categories (Used by SetBudget.jsx)
     */
    @GetMapping("/categories")
    public List<Category> getAllCategories() {
        return categoryRepository.findAll();
    }

    /**
     * Endpoint: POST /api/budgets (Used by SetBudget.jsx)
     */
    @PostMapping("/budgets")
    public ResponseEntity<Budget> createBudget(@RequestBody Budget budget) {
        try {
            Budget savedBudget = budgetService.saveBudget(budget);
            return new ResponseEntity<>(savedBudget, HttpStatus.CREATED);
        } catch (Exception e) {
            e.printStackTrace();
            return new ResponseEntity<>(null, HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }
}