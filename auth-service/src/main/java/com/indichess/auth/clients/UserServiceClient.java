package com.indichess.auth.clients;

import com.indichess.auth.model.DTO.UserDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

@FeignClient(name = "user-service", url = "http://USER-SERVICE/api/v1/user")
public interface UserServiceClient {

    @PostMapping("/")
    UserDTO createUser(UserDTO user);

    @GetMapping("/{username}")
    UserDTO getUserByUsername(@PathVariable("username") String username);
}
