package com.example.demo.repository;

import com.example.demo.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    // ⭐ ADDED METHOD FOR LOGIN ⭐
    Optional<User> findByNameAndPassword(String name, String password);
}