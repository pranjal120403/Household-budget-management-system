package com.example.demo.service;

import com.example.demo.dto.LoginRequest;
import com.example.demo.model.User;
import com.example.demo.model.Subuser;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    public Optional<User> findById(Long id) {
        return userRepository.findById(id);
    }

    // Existing save method used by registration
    public User save(User user) {
        // Ensure bidirectional relationship before saving
        if(user.getSubusers() != null) {
            for(Subuser subuser : user.getSubusers()) {
                subuser.setUser(user);
            }
        }
        return userRepository.save(user);
    }

    // ⭐ NEW METHOD FOR LOGIN LOGIC ⭐
    public Optional<User> loginUser(LoginRequest request) {
        // Looks up user by name AND password (case-sensitive)
        return userRepository.findByNameAndPassword(request.getName(), request.getPassword());
    }

    // ⭐ NEW METHOD FOR UPDATE LOGIC ⭐
    public User updateUser(Long id, User userDetails) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("User not found for this id :: " + id));

        // Update main user fields
        user.setName(userDetails.getName());
        user.setPassword(userDetails.getPassword());
        user.setPhoneNo(userDetails.getPhoneNo());
        user.setAddress(userDetails.getAddress());
        user.setCity(userDetails.getCity());
        user.setLanguage(userDetails.getLanguage());
        user.setState(userDetails.getState());
        user.setGender(userDetails.getGender());

        // --- Handle Subusers Update ---
        // 1. Clear existing subusers (triggers deletion due to orphanRemoval=true)
        user.getSubusers().clear();

        // 2. Add new/updated subusers from the request
        if (userDetails.getSubusers() != null) {
            for (Subuser subuser : userDetails.getSubusers()) {
                // Ensure the Subuser entity knows its parent (User)
                subuser.setUser(user);
                user.getSubusers().add(subuser);
            }
        }
        // --- End Subuser Handling ---

        return userRepository.save(user);
    }
}