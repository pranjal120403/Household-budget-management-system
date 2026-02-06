// src/main/java/com/example/demo/dto/SubcategoryResponse.java

package com.example.demo.dto;

public class SubcategoryResponse {
    private Long id;
    private String name;
    // Renamed from imagePath to imageBase64 to match the frontend DTO expectation (based on the Category fix)
    private String imageBase64;
    private Long categoryId;

    public SubcategoryResponse(Long id, String name, String imageBase64, Long categoryId) {
        this.id = id;
        this.name = name;
        this.imageBase64 = imageBase64;
        this.categoryId = categoryId;
    }

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getImageBase64() { return imageBase64; } // Returns the URL path
    public void setImageBase64(String imageBase64) { this.imageBase64 = imageBase64; }
    public Long getCategoryId() { return categoryId; }
    public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
}