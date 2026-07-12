package com.geotenant.cartography.api.dto;

public record RoutePolylineRequestDto(
    Double originLatitude,
    Double originLongitude,
    Double destinationLatitude,
    Double destinationLongitude) {}
