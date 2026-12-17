package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.service.RazorpayPaymentService;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/webhooks")
public class WebhookController {

    private final RazorpayPaymentService paymentService;

    public WebhookController(RazorpayPaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/razorpay")
    public Map<String, Object> handleRazorpayWebhook(
            @RequestBody String rawPayload,
            @RequestHeader(value = "X-Razorpay-Signature", required = false) String signature,
            @RequestHeader(value = "X-Razorpay-Event-Id", required = false) String eventId) {
        return paymentService.handleWebhook(rawPayload, signature, eventId);
    }
}
