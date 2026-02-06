package com.example.demo.model;

import jakarta.persistence.*;
import com.fasterxml.jackson.annotation.JsonManagedReference;
import java.util.List;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;
    private String password;
    private String phoneNo;
    private String address;
    private String city;
    private String language;
    private String state;
    private String gender;

    // Critical mapping for nested subusers:
    // cascade = CascadeType.ALL ensures subusers are saved/updated/deleted with the user.
    // orphanRemoval = true ensures subusers deleted from the list are removed from the DB.
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonManagedReference
    private List<Subuser> subusers;

    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }

    public String getPhoneNo() { return phoneNo; }
    public void setPhoneNo(String phoneNo) { this.phoneNo = phoneNo; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public String getState() { return state; }
    public void setState(String state) { this.state = state; }

    public String getGender() { return gender; }
    public void setGender(String gender) { this.gender = gender; }

    public List<Subuser> getSubusers() { return subusers; }
    public void setSubusers(List<Subuser> subusers) {
        this.subusers = subusers;
        if(subusers != null) {
            for(Subuser s : subusers) {
                s.setUser(this); // ensure proper bidirectional link
            }
        }
    }
}