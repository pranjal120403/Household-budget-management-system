// src/main/java/com/example/demo/service/CategoryServiceImpl.java

package com.example.demo.service;

import com.example.demo.dto.CategoryRequest;
import com.example.demo.dto.CategoryResponse;
import com.example.demo.dto.SubcategoryResponse;
import com.example.demo.repository.CategoryRepository;
import com.example.demo.model.Category;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;
import java.util.stream.Collectors;
import java.util.NoSuchElementException;

@Service
public class CategoryServiceImpl implements CategoryService {

    // File storage location (must be created: src/main/resources/static/images)
    private final Path fileStorageLocation = Paths.get("src/main/resources/static/images").toAbsolutePath().normalize();

    private final CategoryRepository categoryRepository;

    public CategoryServiceImpl(CategoryRepository categoryRepository) throws IOException {
        this.categoryRepository = categoryRepository;
        // Ensure the directory exists
        Files.createDirectories(this.fileStorageLocation);
    }

    // --- Helper Methods ---

    private CategoryResponse convertToResponse(Category category) {
        String imageUrl = (category.getImagePath() != null) ? "/images/" + category.getImagePath() : null;
        List<SubcategoryResponse> subcategoryResponses = Collections.emptyList();

        return new CategoryResponse(
                category.getId(), category.getName(), imageUrl, subcategoryResponses
        );
    }

    private String saveImageFile(Long categoryId, MultipartFile file) throws IOException {
        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename());
        String fileExtension = originalFilename.contains(".") ? originalFilename.substring(originalFilename.lastIndexOf(".")) : "";
        String newFileName = "category-" + categoryId + fileExtension;

        Path targetLocation = this.fileStorageLocation.resolve(newFileName);
        Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

        return newFileName;
    }

    // --- CRUD Operations ---

    @Override
    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) throws IOException {
        Category category = new Category();
        category.setName(request.getName());

        Category savedCategory = categoryRepository.save(category);

        if (request.getImageFile() != null && !request.getImageFile().isEmpty()) {
            String fileName = saveImageFile(savedCategory.getId(), request.getImageFile());
            savedCategory.setImagePath(fileName);
            savedCategory = categoryRepository.save(savedCategory);
        }

        return convertToResponse(savedCategory);
    }

    @Override
    public List<CategoryResponse> getAllCategories() {
        return categoryRepository.findAll().stream().map(this::convertToResponse).collect(Collectors.toList());
    }

    @Override
    public CategoryResponse getCategoryById(Long id) {
        return categoryRepository.findById(id).map(this::convertToResponse).orElse(null);
    }

    @Override
    @Transactional
    public CategoryResponse updateCategory(Long id, CategoryRequest request) throws IOException {
        Category existingCategory = categoryRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Category not found for update with ID: " + id));

        existingCategory.setName(request.getName());

        if (request.getImageFile() != null && !request.getImageFile().isEmpty()) {
            String fileName = saveImageFile(existingCategory.getId(), request.getImageFile());
            existingCategory.setImagePath(fileName);
        }

        Category updatedCategory = categoryRepository.save(existingCategory);

        return convertToResponse(updatedCategory);
    }

    @Override
    @Transactional
    public void deleteCategory(Long id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Category not found for deletion with ID: " + id));

        if (category.getImagePath() != null) {
            try {
                Path filePath = this.fileStorageLocation.resolve(category.getImagePath()).normalize();
                Files.deleteIfExists(filePath);
            } catch (IOException e) {
                System.err.println("Could not delete file for category ID " + id + ": " + e.getMessage());
            }
        }
        categoryRepository.delete(category);
    }
}