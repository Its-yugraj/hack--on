package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.dto.RegistrationDtos.ParticipantDashboardDto;
import edu.ghrce.itinfinitum.dto.RegistrationDtos.UpdateParticipantDetailsRequest;
import edu.ghrce.itinfinitum.entity.*;
import edu.ghrce.itinfinitum.exception.ApiException;
import edu.ghrce.itinfinitum.repository.*;
import edu.ghrce.itinfinitum.security.AuthPrincipal;
import edu.ghrce.itinfinitum.service.PdfGenerationService;
import edu.ghrce.itinfinitum.service.RegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/participant")
public class ParticipantController {

    private final RegistrationService registrationService;
    private final TeamRepository teamRepository;
    private final RegistrationRepository registrationRepository;
    private final ParticipantRepository participantRepository;
    private final PaymentRepository paymentRepository;
    private final CertificateRepository certificateRepository;
    private final PdfGenerationService pdfService;

    public ParticipantController(
            RegistrationService registrationService,
            TeamRepository teamRepository,
            RegistrationRepository registrationRepository,
            ParticipantRepository participantRepository,
            PaymentRepository paymentRepository,
            CertificateRepository certificateRepository,
            PdfGenerationService pdfService) {
        this.registrationService = registrationService;
        this.teamRepository = teamRepository;
        this.registrationRepository = registrationRepository;
        this.participantRepository = participantRepository;
        this.paymentRepository = paymentRepository;
        this.certificateRepository = certificateRepository;
        this.pdfService = pdfService;
    }

    @GetMapping("/dashboard")
    public ParticipantDashboardDto getDashboard(Authentication auth) {
        AuthPrincipal p = requireParticipant(auth);
        return registrationService.getParticipantDashboard(p.id());
    }

    @PutMapping("/team")
    public ParticipantDashboardDto updateTeam(
            Authentication auth,
            @Valid @RequestBody UpdateParticipantDetailsRequest req) {
        AuthPrincipal p = requireParticipant(auth);
        return registrationService.updatePermittedDetails(p.id(), req);
    }

    @GetMapping("/confirmation/pdf")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadConfirmationPdf(Authentication auth) {
        AuthPrincipal principal = requireParticipant(auth);
        Team team = teamRepository.findById(principal.id())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Team not found"));
        Registration reg = registrationRepository.findByTeamId(team.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Registration not found"));
        List<Participant> parts = participantRepository.findByTeamIdOrderByIsLeaderDescIdAsc(team.getId());

        byte[] pdf = pdfService.generateTeamConfirmationPdf(team, reg, parts);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + team.getTeamCode() + "-confirmation.pdf")
                .body(pdf);
    }

    @GetMapping("/receipt/{paymentId}/pdf")
    @Transactional(readOnly = true)
    public ResponseEntity<byte[]> downloadReceiptPdf(Authentication auth, @PathVariable Long paymentId) {
        AuthPrincipal principal = requireParticipant(auth);
        Payment payment = paymentRepository.findById(paymentId)
                .filter(pay -> pay.getTeam().getId().equals(principal.id()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Payment receipt not found"));

        byte[] pdf = pdfService.generatePaymentReceiptPdf(payment.getTeam(), payment);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + payment.getReceiptNumber() + ".pdf")
                .body(pdf);
    }

    @GetMapping("/certificate/{participantId}/pdf")
    @Transactional
    public ResponseEntity<byte[]> downloadCertificatePdf(Authentication auth, @PathVariable Long participantId) {
        AuthPrincipal principal = requireParticipant(auth);
        Certificate cert = certificateRepository.findByParticipantIdAndCertificateType(participantId, "PARTICIPATION")
                .filter(c -> c.getTeam().getId().equals(principal.id()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Certificate not issued yet for this participant."));

        cert.setDownloadCount(cert.getDownloadCount() + 1);
        certificateRepository.save(cert);

        byte[] pdf = pdfService.generateCertificatePdf(cert.getEvent(), cert.getTeam(), cert.getParticipant(), cert);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=" + cert.getCertificateCode() + ".pdf")
                .body(pdf);
    }

    private AuthPrincipal requireParticipant(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof AuthPrincipal p) || !"PARTICIPANT".equals(p.principalType())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Participant access required.");
        }
        return p;
    }
}
