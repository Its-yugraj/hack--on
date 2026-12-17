package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.dto.RegistrationDtos.*;
import edu.ghrce.itinfinitum.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/registrations")
public class RegistrationController {

    private final RegistrationService registrationService;

    public RegistrationController(RegistrationService registrationService) {
        this.registrationService = registrationService;
    }

    @PostMapping("/calculate-fee")
    public FeeCalculationResponse calculateFee(@Valid @RequestBody FeeCalculationRequest req) {
        return registrationService.calculateFee(req.eventSlug(), req.memberCount());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TeamRegistrationResponse registerTeam(@Valid @RequestBody CreateTeamRegistrationRequest req) {
        return registrationService.registerTeam(req);
    }
}
