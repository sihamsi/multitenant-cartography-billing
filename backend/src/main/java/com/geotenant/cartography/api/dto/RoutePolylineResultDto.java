package com.geotenant.cartography.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record RoutePolylineResultDto(
    boolean found,
    String encodedPolyline,
    List<RoutePointDto> points,
    boolean fallbackStraightLine,
    Integer distanceMeters,
    Integer durationSeconds) {}
