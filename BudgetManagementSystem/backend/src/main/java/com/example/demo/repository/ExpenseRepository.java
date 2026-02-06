package com.example.demo.repository;

import com.example.demo.model.Expense;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, Long> {
    // Find all expenses for a user by their ID
    List<Expense> findByUserId(Long userId);

    // Find all expenses for a user in a specific category
    List<Expense> findByUserIdAndCategoryId(Long userId, Long categoryId);

    // Find a specific expense for a user/category/subcategory (to check for existing entries)
    List<Expense> findByUserIdAndCategoryIdAndSubcategoryId(Long userId, Long categoryId, Long subcategoryId);
}