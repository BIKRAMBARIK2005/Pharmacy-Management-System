package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.UserDtos.*;
import com.pharmacy.pms.entity.Role;
import com.pharmacy.pms.entity.User;
import com.pharmacy.pms.exception.BadRequestException;
import com.pharmacy.pms.exception.ConflictException;
import com.pharmacy.pms.exception.ResourceNotFoundException;
import com.pharmacy.pms.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> searchUsers(String keyword, Role role) {
        return userRepository.searchUsers(keyword, role).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public UserResponse getById(Long id) {
        return toResponse(findUser(id));
    }

    @Transactional
    public UserResponse createUser(UserRequest request) {
        String username = request.username().trim();
        String email = request.email().trim().toLowerCase();

        if (userRepository.existsByUsername(username)) {
            throw new ConflictException("Username '" + username + "' already exists.");
        }
        if (userRepository.existsByEmail(email)) {
            throw new ConflictException("Email '" + email + "' already exists.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setUsername(username);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        user.setRole(request.role());
        user.setActive(request.active() == null || request.active());

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public UserResponse updateUser(Long id, UserUpdateRequest request) {
        User user = findUser(id);
        String email = request.email().trim().toLowerCase();

        userRepository.findByEmail(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new ConflictException("Email '" + email + "' is already used by another user.");
                });

        if (user.getRole() == Role.ADMIN && request.role() != Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new BadRequestException("Cannot change role of the last remaining administrator.");
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        if (request.password() != null && !request.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        user.setPhone(request.phone() != null ? request.phone().trim() : null);
        user.setRole(request.role());
        user.setActive(request.active());

        return toResponse(userRepository.save(user));
    }

    @Transactional
    public void deleteUser(Long id, String currentUsername) {
        User user = findUser(id);
        if (user.getUsername().equalsIgnoreCase(currentUsername)) {
            throw new BadRequestException("You cannot delete your own active account.");
        }
        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new BadRequestException("Cannot delete the last remaining administrator.");
        }
        userRepository.delete(user);
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + id));
    }

    private UserResponse toResponse(User u) {
        return new UserResponse(
                u.getId(),
                u.getFullName(),
                u.getUsername(),
                u.getEmail(),
                u.getPhone(),
                u.getRole(),
                u.getActive(),
                u.getCreatedAt()
        );
    }
}
