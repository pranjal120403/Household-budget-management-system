package com.example.demo.controller;

import com.example.demo.model.Subuser;
import com.example.demo.service.SubUserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/subusers")
@CrossOrigin(origins = "http://localhost:3000")
public class SubUserController {

    @Autowired
    private SubUserService subUserService;

    @GetMapping("/{userId}")
    public List<Subuser> getSubUsersByUser(@PathVariable Long userId) {
        return subUserService.getSubUsersByUserId(userId);
    }

    @PostMapping("/{userId}")
    public Subuser addSubUser(@PathVariable Long userId, @RequestBody Subuser subUser) {
        return subUserService.addSubUser(userId, subUser);
    }

    @DeleteMapping("/{id}")
    public void deleteSubUser(@PathVariable Long id) {
        subUserService.deleteSubUser(id);
    }
}
