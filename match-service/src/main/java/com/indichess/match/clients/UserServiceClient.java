package com.indichess.match.clients;

import com.indichess.match.model.DTO.UserDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "user-service")
public interface UserServiceClient {

    // Method to get user details by userId
    @GetMapping("/api/v1/user/{id}")
    UserDTO getUserById(@PathVariable("id") Long userId);

    @GetMapping("/api/v1/user/{username}")
    UserDTO getUserByUsername(@PathVariable("username") String username);
}
