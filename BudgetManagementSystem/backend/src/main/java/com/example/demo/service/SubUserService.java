package com.example.demo.service;

import com.example.demo.model.Subuser;
import com.example.demo.model.User;
import com.example.demo.repository.SubUserRepository;
import com.example.demo.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import java.util.List;

@Service
public class SubUserService {

    @Autowired
    private SubUserRepository subUserRepository;

    @Autowired
    private UserRepository userRepository;

    public List<Subuser> getSubUsersByUserId(Long userId) {
        return subUserRepository.findByUserId(userId);
    }

    public Subuser addSubUser(Long userId, Subuser subUser) {
        User user = userRepository.findById(userId).orElseThrow();
        subUser.setUser(user);
        return subUserRepository.save(subUser);
    }

    public void deleteSubUser(Long id) {
        subUserRepository.deleteById(id);
    }
}
