package com.geotenant.cartography.security;

public record AdminLoginResponseDto(String token, String role, String email) {}
