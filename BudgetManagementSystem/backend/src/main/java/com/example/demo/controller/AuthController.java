package com.example.demo.controller;
//We need these tools to build a web controller that can handle incoming JSON data and send back HTTP responses.
import com.example.demo.dto.LoginRequest;
import com.example.demo.model.User;
import com.example.demo.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController    //combines @Controller and @ResponseBody,meaning every method here automatically returns data directly to the web client
@RequestMapping("/api/auth") // Base URL for authentication
@CrossOrigin(origins = "http://localhost:3000")
public class AuthController {

    private final UserService userService;

    @Autowired
    public AuthController(UserService userService) {
        this.userService = userService;
    }

    /**
     * Handles user login with name and password.
     * Endpoint: POST /api/auth/login
     */
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {

        Optional<User> userOptional = userService.loginUser(request);

        if (userOptional.isPresent()) {
            // Login successful. Returns the user object with HTTP 200 OK.
            return new ResponseEntity<>(userOptional.get(), HttpStatus.OK);
        } else {
            // Login failed. Returns 401 Unauthorized.
            return new ResponseEntity<>("Invalid username or password", HttpStatus.UNAUTHORIZED);
        }
    }
}