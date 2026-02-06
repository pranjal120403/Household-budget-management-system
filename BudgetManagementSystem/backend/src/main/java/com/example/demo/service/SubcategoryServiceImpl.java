// src/main/java/com/example/demo/service/SubcategoryServiceImpl.java

package com.example.demo.service;

import com.example.demo.dto.SubcategoryRequest;
import com.example.demo.dto.SubcategoryResponse;
import com.example.demo.model.Category;
import com.example.demo.model.Subcategory;
import com.example.demo.repository.CategoryRepository;
import com.example.demo.repository.SubcategoryRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.nio.file.*;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@Service
public class SubcategoryServiceImpl implements SubcategoryService {

    private final Path fileStorageLocation = Paths.get("src/main/resources/static/images").toAbsolutePath().normalize();

    private final SubcategoryRepository subcategoryRepository;
    private final CategoryRepository categoryRepository;

    public SubcategoryServiceImpl(SubcategoryRepository subcategoryRepository, CategoryRepository categoryRepository) throws IOException {
        this.subcategoryRepository = subcategoryRepository;
        this.categoryRepository = categoryRepository;
        Files.createDirectories(this.fileStorageLocation);
    }

    // --- Helper Methods ---
    private SubcategoryResponse convertToResponse(Subcategory subcategory) {
        String imageUrl = (subcategory.getImagePath() != null) ? "/images/" + subcategory.getImagePath() : null;

        return new SubcategoryResponse(
                subcategory.getId(),
                subcategory.getName(),
                imageUrl,
                subcategory.getCategory().getId()
        );
    }

    private String saveImageFile(Long subcategoryId, MultipartFile file) throws IOException {
        String originalFilename = StringUtils.cleanPath(file.getOriginalFilename());
        String fileExtension = originalFilename.contains(".") ? originalFilename.substring(originalFilename.lastIndexOf(".")) : "";
        String newFileName = "subcategory-" + subcategoryId + fileExtension;

        Path targetLocation = this.fileStorageLocation.resolve(newFileName);
        Files.copy(file.getInputStream(), targetLocation, StandardCopyOption.REPLACE_EXISTING);

        return newFileName;
    }

    private void deleteImageFile(String filename) {
        if (filename != null) {
            try {
                Path filePath = this.fileStorageLocation.resolve(filename).normalize();
                Files.deleteIfExists(filePath);
            } catch (IOException e) {
                System.err.println("Could not delete file " + filename + ": " + e.getMessage());
            }
        }
    }

    // ------------------------------------
    // 2. CRUD OPERATIONS (Interface implementation)
    // ------------------------------------

    @Override
    @Transactional
    public SubcategoryResponse createSubcategory(Long categoryId, SubcategoryRequest request) throws IOException {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new NoSuchElementException("Category not found with ID: " + categoryId));

        Subcategory subcategory = new Subcategory();
        subcategory.setName(request.getName());
        subcategory.setCategory(category);

        Subcategory savedSubcategory = subcategoryRepository.save(subcategory);

        if (request.getImageFile() != null && !request.getImageFile().isEmpty()) {
            String fileName = saveImageFile(savedSubcategory.getId(), request.getImageFile());
            savedSubcategory.setImagePath(fileName);
            savedSubcategory = subcategoryRepository.save(savedSubcategory);
        }

        return convertToResponse(savedSubcategory);
    }

    @Override
    public List<SubcategoryResponse> getSubcategoriesByCategoryId(Long categoryId) {
        if (!categoryRepository.existsById(categoryId)) {
            throw new NoSuchElementException("Category not found with ID: " + categoryId);
        }

        // Assumes you have a findByCategoryId method in SubcategoryRepository
        return subcategoryRepository.findByCategoryId(categoryId).stream()
                .map(this::convertToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public SubcategoryResponse getSubcategoryById(Long id) {
        return subcategoryRepository.findById(id).map(this::convertToResponse).orElse(null);
    }

    @Override
    @Transactional
    public SubcategoryResponse updateSubcategory(Long subcategoryId, SubcategoryRequest request) throws IOException {
        Subcategory existingSubcategory = subcategoryRepository.findById(subcategoryId)
                .orElseThrow(() -> new NoSuchElementException("Subcategory not found for update with ID: " + subcategoryId));

        existingSubcategory.setName(request.getName());

        if (request.getImageFile() != null && !request.getImageFile().isEmpty()) {
            String fileName = saveImageFile(existingSubcategory.getId(), request.getImageFile());
            existingSubcategory.setImagePath(fileName);
        }

        Subcategory updatedSubcategory = subcategoryRepository.save(existingSubcategory);

        return convertToResponse(updatedSubcategory);
    }

    @Override
    @Transactional
    public void deleteSubcategory(Long subcategoryId) {
        Subcategory subcategory = subcategoryRepository.findById(subcategoryId)
                .orElseThrow(() -> new NoSuchElementException("Subcategory not found for deletion with ID: " + subcategoryId));

        deleteImageFile(subcategory.getImagePath());
        subcategoryRepository.delete(subcategory);
    }
}