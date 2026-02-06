// src/main/java/com/example/demo/service/CategoryService.java

package com.example.demo.service;

import com.example.demo.dto.CategoryRequest;
import com.example.demo.dto.CategoryResponse;
import java.io.IOException;
import java.util.List;

public interface CategoryService {

    CategoryResponse createCategory(CategoryRequest request) throws IOException;

    List<CategoryResponse> getAllCategories();

    CategoryResponse getCategoryById(Long id);

    CategoryResponse updateCategory(Long id, CategoryRequest request) throws IOException;

    void deleteCategory(Long id);
}