// src/main/java/com/example/demo/dto/SubcategoryRequest.java

package com.example.demo.dto;

import org.springframework.web.multipart.MultipartFile;

public class SubcategoryRequest {
    private String name;
    private MultipartFile imageFile;
    // categoryId is needed when creating a new subcategory

    public SubcategoryRequest(String name, MultipartFile imageFile) {
        this.name = name;
        this.imageFile = imageFile;
    }

    // Getters and Setters
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public MultipartFile getImageFile() { return imageFile; }
    public void setImageFile(MultipartFile imageFile) { this.imageFile = imageFile; }
}