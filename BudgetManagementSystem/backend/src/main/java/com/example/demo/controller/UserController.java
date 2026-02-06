package com.example.demo.controller;

import com.example.demo.model.User;
import com.example.demo.model.Subuser;
import com.example.demo.repository.UserRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@CrossOrigin(origins = "http://localhost:3000")
@RestController
@RequestMapping("/api/users") // Base URL: /api/users
public class UserController {

    private final UserRepository userRepository;
    public UserController(UserRepository userRepository){ this.userRepository = userRepository; }

    // ✅ REGISTRATION ENDPOINT (POST /api/users) - Preserved
    @PostMapping
    public User addUser(@RequestBody User user){
        if(user.getSubusers() != null){
            user.getSubusers().forEach(s -> s.setUser(user));
        }
        return userRepository.save(user);
    }

    @GetMapping
    public List<User> getAllUsers(){
        return userRepository.findAll();
    }

    // ⭐ ADDED: EDIT/UPDATE METHOD (PUT /api/users/{id}) ⭐
    @PutMapping("/{id}")
    public User updateUser(@PathVariable Long id, @RequestBody User userDetails) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + id));

        // Update main user fields
        user.setName(userDetails.getName());
        user.setPassword(userDetails.getPassword());
        user.setPhoneNo(userDetails.getPhoneNo());
        user.setAddress(userDetails.getAddress());
        user.setCity(userDetails.getCity());
        user.setLanguage(userDetails.getLanguage());
        user.setState(userDetails.getState());
        user.setGender(userDetails.getGender());

        // Handle Subusers Update: Clear old, add new
        user.getSubusers().clear();

        if (userDetails.getSubusers() != null) {
            for (Subuser subuser : userDetails.getSubusers()) {
                subuser.setUser(user);
                user.getSubusers().add(subuser);
            }
        }

        return userRepository.save(user);
    }

    @DeleteMapping("/{id}")
    public String deleteUser(@PathVariable Long id){
        userRepository.deleteById(id);
        return "User deleted";
    }
}