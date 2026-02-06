// C:\Users\sapna\IdeaProjects\demo\src\main\java\com\example\demo\dto\CategoryResponse.java

package com.example.demo.dto;
import java.util.List;
import com.example.demo.dto.SubcategoryResponse;// 🔥 ADD THIS LINE
//
public class CategoryResponse {
    private Long id;
    private String name;
    // Base64 string for direct image display in React
    private String imageBase64;

    // List of subcategories
    private List<SubcategoryResponse> subcategories;

    // Constructor, Getters, and Setters...

    public CategoryResponse() {}

    public CategoryResponse(Long id, String name, String imageBase64, List<SubcategoryResponse> subcategories) {
        this.id = id;
        this.name = name;
        this.imageBase64 = imageBase64;
        this.subcategories = subcategories;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getImageBase64() {
        return imageBase64;
    }

    public void setImageBase64(String imageBase64) {
        this.imageBase64 = imageBase64;
    }

    public List<SubcategoryResponse> getSubcategories() {
        return subcategories;
    }

    public void setSubcategories(List<SubcategoryResponse> subcategories) {
        this.subcategories = subcategories;
    }
}