package com.example.demo.service;

import com.example.demo.model.Budget;
import com.example.demo.model.BudgetDetail;
import com.example.demo.repository.BudgetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class BudgetService {

    @Autowired
    private BudgetRepository budgetRepository;

    public Budget saveBudget(Budget budget) {
        // 1. Ensure the bidirectional relationship is set before saving
        if (budget.getDetails() != null) {
            for (BudgetDetail detail : budget.getDetails()) {
                // Set the back-reference to the parent Budget object
                detail.setBudget(budget);

                // ⭐ Logic for custom category: If categoryId is null or 0, it's a custom category.
                // We'll rely on the frontend to pass the custom name, but here's where you might clean up.
                if (detail.getCategoryId() == null || detail.getCategoryId().equals(0L)) {
                    // Make sure custom name is not null if it's a custom category
                    if (detail.getCustomCategoryName() == null || detail.getCustomCategoryName().trim().isEmpty()) {
                        // Handle error or set a default name
                        detail.setCustomCategoryName("Other Custom");
                    }
                    detail.setCategoryId(null); // Explicitly set to null for the DB
                }
            }
        }

        // 2. Save the Budget (JPA handles cascade save of details)
        return budgetRepository.save(budget);
    }
}