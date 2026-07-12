package com.geotenant.cartography.security;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/carto/v1/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    @PostMapping("/admin/login")
    public AdminLoginResponseDto login(@RequestBody AdminLoginRequestDto req) {
        String token = adminAuthService.login(req.email(), req.password());
        return new AdminLoginResponseDto(token, "ADMIN", req.email());
    }
}
