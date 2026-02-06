// src/main/java/com/example/demo/controller/SubcategoryController.java

package com.example.demo.controller;

import com.example.demo.dto.SubcategoryRequest;
import com.example.demo.dto.SubcategoryResponse;
import com.example.demo.service.SubcategoryService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/admin/categories/{categoryId}/subcategories")
public class SubcategoryController {

    private final SubcategoryService subcategoryService;

    public SubcategoryController(SubcategoryService subcategoryService) {
        this.subcategoryService = subcategoryService;
    }

    // 1. READ All Subcategories for a Category (GET)
    @GetMapping
    public ResponseEntity<List<SubcategoryResponse>> getSubcategories(
            @PathVariable Long categoryId) {
        List<SubcategoryResponse> subcategories = subcategoryService.getSubcategoriesByCategoryId(categoryId);
        return new ResponseEntity<>(subcategories, HttpStatus.OK);
    }

    // 2. CREATE Subcategory (POST)
    @PostMapping
    public ResponseEntity<SubcategoryResponse> createSubcategory(
            @PathVariable Long categoryId,
            @RequestParam("name") String name,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile) throws IOException {

        SubcategoryRequest request = new SubcategoryRequest(name, imageFile);
        SubcategoryResponse response = subcategoryService.createSubcategory(categoryId, request);
        return new ResponseEntity<>(response, HttpStatus.CREATED);
    }

    // 3. UPDATE Subcategory (PUT) - FIX FOR 404
    @PutMapping("/{subcategoryId}")
    public ResponseEntity<SubcategoryResponse> updateSubcategory(
            @PathVariable Long categoryId,
            @PathVariable Long subcategoryId,
            @RequestParam("name") String name,
            @RequestParam(value = "imageFile", required = false) MultipartFile imageFile) throws IOException {

        SubcategoryRequest request = new SubcategoryRequest(name, imageFile);

        SubcategoryResponse response = subcategoryService.updateSubcategory(subcategoryId, request);

        return new ResponseEntity<>(response, HttpStatus.OK);
    }

    // 4. DELETE Subcategory (DELETE)
    @DeleteMapping("/{subcategoryId}")
    public ResponseEntity<Void> deleteSubcategory(
            @PathVariable Long categoryId,
            @PathVariable Long subcategoryId) {

        subcategoryService.deleteSubcategory(subcategoryId);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }
}