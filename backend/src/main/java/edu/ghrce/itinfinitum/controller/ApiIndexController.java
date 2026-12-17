package edu.ghrce.itinfinitum.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Map;

@RestController
public class ApiIndexController {

    @Value("${app.public-url:http://localhost:5173}")
    private String publicUrl;

    @GetMapping({"/", "/api"})
    public Map<String, Object> index() {
        Map<String, Object> info = new LinkedHashMap<>();
        info.put("service", "IT INFINITUM Hackathon Platform API");
        info.put("status", "UP");
        info.put("frontendUrl", publicUrl);
        info.put("adminPortal", publicUrl + "/admin");
        info.put("participantPortal", publicUrl + "/dashboard");
        info.put("publicEndpoints", Map.of(
                "bootstrap", "/api/public/bootstrap",
                "events", "/api/public/events",
                "health", "/actuator/health",
                "h2Console", "/h2-console"
        ));
        return info;
    }
}
