package com.indichess.auth.service;

import com.indichess.auth.clients.UserServiceClient;
import com.indichess.auth.model.AuthUser;
import com.indichess.auth.model.DTO.AuthUserDTO;
import com.indichess.auth.model.DTO.LoginRequestDTO;
import com.indichess.auth.model.DTO.LoginResponseDTO;
import com.indichess.auth.model.DTO.UserDTO;
import com.indichess.auth.repo.AuthUserRepo;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;
    private final AuthUserRepo authUserRepo;
    private final UserServiceClient userServiceClient;

    public AuthUserDTO createUser(AuthUser user) {
        // 1. Check if user already exists in Auth DB
        AuthUser existingAuthUser = authUserRepo.findUserByUsername(user.getUsername());
        if (existingAuthUser != null) {
            // Check if user exists in User Service for consistency
            try {
                userServiceClient.getUserByUsername(user.getUsername());
                // If checking succeeds, user exists in both.
                throw new RuntimeException("User already exists");
            } catch (Exception e) {
                // If 404 or error, assume missing in User Service. SYNC IT.
                System.out.println("User exists in Auth but missing/error in User Service. Syncing...");
                try {
                    userServiceClient.createUser(
                            new UserDTO(existingAuthUser.getUserId(), existingAuthUser.getUsername(),
                                    existingAuthUser.getEmailId()));
                    return new AuthUserDTO(existingAuthUser.getUserId(), existingAuthUser.getUsername(),
                            existingAuthUser.getEmailId());
                } catch (Exception syncEx) {
                    throw new RuntimeException("Failed to sync existing user to User Service: " + syncEx.getMessage());
                }
            }
        }

        String encodedPassword = passwordEncoder.encode(user.getPassword());
        user.setPassword(encodedPassword);
        AuthUser createdUser = authUserRepo.save(user);
        AuthUserDTO returnedUserDTO = new AuthUserDTO(createdUser.getUserId(), createdUser.getUsername(),
                createdUser.getEmailId());
        // save the same user into user-service as well
        try {
            userServiceClient.createUser(
                    new UserDTO(createdUser.getUserId(), createdUser.getUsername(), createdUser.getEmailId()));
        } catch (Exception e) {
            // If user service fails, we should probably rollback the auth user creation
            authUserRepo.delete(createdUser);
            throw new RuntimeException("Failed to create user in User Service: " + e.getMessage());
        }
        return returnedUserDTO;
    }

    public Optional<?> handleLogin(LoginRequestDTO loginRequestDTO, HttpServletRequest request,
            HttpServletResponse response) {
        AuthUser user = authUserRepo.findUserByUsername(loginRequestDTO.getUsername());
        if (user == null)
            return Optional.of(null);
        if (!passwordEncoder.matches(loginRequestDTO.getPassword(), user.getPassword())) {
            // Fix: verify password using matches() not equals() on encoded string
            return Optional.of("Invalid Credentials");
        }

        // SELF-HEALING: Ensure user exists in User Service before issuing token
        try {
            userServiceClient.getUserByUsername(user.getUsername());
        } catch (Exception e) {
            System.out
                    .println("⚠️ Login detected zombie user (Missing in User Service). Syncing: " + user.getUsername());
            try {
                userServiceClient.createUser(
                        new UserDTO(user.getUserId(), user.getUsername(), user.getEmailId()));
            } catch (Exception syncEx) {
                System.err.println("❌ Failed to sync user during login: " + syncEx.getMessage());
                // We allow login to proceed but log the error - or should we block?
                // Proceeding might lead to match errors, but blocking prevents everything.
                // Let's proceed but warn.
            }
        }

        String jwt = jwtService.generateToken(user.getUsername(), user.getUserId());
        LoginResponseDTO loggedInUser = new LoginResponseDTO(user.getUsername(), jwt);

        System.out.println("Creating JWT cookie with value length: " + jwt.length());

        // Test with minimal cookie settings first
        ResponseCookie cookie = ResponseCookie.from("JWT", jwt)
                .httpOnly(true)
                .secure(false)
                .path("/")
                .maxAge(86400)
                .sameSite("Lax")
                // No domain setting
                .build();

        String cookieString = cookie.toString();
        System.out.println("Cookie string: " + cookieString);

        // Add to response
        response.addHeader(HttpHeaders.SET_COOKIE, cookieString);

        // Also test with a non-HttpOnly cookie
        ResponseCookie testCookie = ResponseCookie.from("TEST_COOKIE", "test123")
                .httpOnly(false) // Accessible by JavaScript
                .secure(false)
                .path("/")
                .maxAge(3600)
                .sameSite("Lax")
                .build();

        response.addHeader(HttpHeaders.SET_COOKIE, testCookie.toString());

        return Optional.of(loggedInUser);
    }

    public ResponseEntity<?> handleLogout(HttpServletRequest request, HttpServletResponse response) {
        Cookie[] cookies = request.getCookies();
        Cookie jwtCookie = null;
        if (cookies != null) {
            for (Cookie cookie : cookies) {
                if ("JWT".equals(cookie.getName())) { // Assuming "JWT" is the cookie name
                    jwtCookie = cookie;
                    break;
                }
            }
        }
        if (jwtCookie != null) {
            jwtCookie.setValue(null);
            jwtCookie.setMaxAge(0);
            jwtCookie.setPath("/");
            response.addCookie(jwtCookie); // Add cookie back to response to delete it
            request.getSession().invalidate(); // optional
            // Step 4: Clear the authentication from security context
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null) {
                SecurityContextHolder.getContext().setAuthentication(null);
            }
            return ResponseEntity.ok("User logged out successfully");
        } else {
            return ResponseEntity.status(400).body("No JWT token found, user already logged out");
        }
    }

}
