package com.indichess.user.service;

import com.indichess.user.model.DTO.UserDTO;
import com.indichess.user.model.User;
import com.indichess.user.repo.UserRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepo userRepo;

    public UserDTO getUserById(Long id) {
        User user = userRepo.getUserByUserId(id);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        UserDTO userDTO = new UserDTO(user.getUserId(), user.getUsername(), user.getEmailId());
        return userDTO;
    }

    public UserDTO getUserByUsername(String username) {
        User user = userRepo.getUserByUsername(username);
        if (user == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found");
        }
        UserDTO userDTO = new UserDTO(user.getUserId(), user.getUsername(), user.getEmailId());
        return userDTO;
    }

    public UserDTO createUser(UserDTO user) {
        System.out.println("Inside User-Service userService: " + user);
        if (user.getUserId() == null) {
            System.err.println("Error: UserId is null!");
            throw new RuntimeException("UserId cannot be null");
        }

        try {
            User createdUser = new User(user.getUserId(), user.getUsername(), user.getEmailId());
            createdUser.setRating(250);
            userRepo.save(createdUser);
            System.out.println("User saved successfully: " + createdUser);
            return user;
        } catch (Exception e) {
            System.err.println("Error saving user: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }
    }
}
