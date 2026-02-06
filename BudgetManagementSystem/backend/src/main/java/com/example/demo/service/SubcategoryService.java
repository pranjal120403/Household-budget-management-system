// src/main/java/com/example/demo/service/SubcategoryService.java (Interface)

package com.example.demo.service;

import com.example.demo.dto.SubcategoryRequest;
import com.example.demo.dto.SubcategoryResponse;
import java.io.IOException;
import java.util.List;

public interface SubcategoryService {

    // CREATE: Requires categoryId to link the new subcategory
    SubcategoryResponse createSubcategory(Long categoryId, SubcategoryRequest request) throws IOException;

    // READ: Get all subcategories for a specific category
    List<SubcategoryResponse> getSubcategoriesByCategoryId(Long categoryId);

    // READ: Get a single subcategory by its ID
    SubcategoryResponse getSubcategoryById(Long id);

    // UPDATE: Requires the subcategoryId for the target object
    SubcategoryResponse updateSubcategory(Long subcategoryId, SubcategoryRequest request) throws IOException;

    // DELETE: Requires the subcategoryId for deletion
    void deleteSubcategory(Long subcategoryId);
}