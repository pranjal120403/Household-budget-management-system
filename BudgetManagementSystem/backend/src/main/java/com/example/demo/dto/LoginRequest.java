package com.example.demo.dto;

// Place this file in: src/main/java/com/example/demo/dto/LoginRequest.java

public class LoginRequest {
    private String name;
    private String password;

    // Getters and Setters
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}