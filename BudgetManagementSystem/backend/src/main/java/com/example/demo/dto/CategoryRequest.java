// src/main/java/com/example/project/dto/CategoryRequest.java

package com.example.demo.dto;

import org.springframework.web.multipart.MultipartFile;

public class CategoryRequest {

    private String name;
    private MultipartFile imageFile;

    // Constructor required by the Controller
    public CategoryRequest(String name, MultipartFile imageFile) {
        this.name = name;
        this.imageFile = imageFile;
    }

    // Getters and Setters

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public MultipartFile getImageFile() {
        return imageFile;
    }

    public void setImageFile(MultipartFile imageFile) {
        this.imageFile = imageFile;
    }
}