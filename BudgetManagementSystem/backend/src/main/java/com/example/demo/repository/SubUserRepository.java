package com.example.demo.repository;

import com.example.demo.model.Subuser;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface SubUserRepository extends JpaRepository<Subuser, Long> {

    // Custom method to find subusers by user id
    List<Subuser> findByUserId(Long userId);
}
