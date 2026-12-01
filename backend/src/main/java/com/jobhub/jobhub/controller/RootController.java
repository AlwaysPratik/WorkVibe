package com.jobhub.jobhub.controller;

import com.jobhub.jobhub.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Root and health endpoints for the WorkVibe backend service.
 */
@RestController
public class RootController {

    @GetMapping({"/", "/api", "/health"})
    public ResponseEntity<ApiResponse<Map<String, String>>> root() {
        return ResponseEntity.ok(ApiResponse.success(
                "WorkVibe API is running",
                Map.of(
                        "service", "WorkVibe Backend",
                        "status", "UP",
                        "frontend", "https://workvibe-alpha.vercel.app"
                )
        ));
    }
}
