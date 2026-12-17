package edu.ghrce.itinfinitum.controller;

import edu.ghrce.itinfinitum.dto.PaymentDtos.*;
import edu.ghrce.itinfinitum.service.RazorpayPaymentService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final RazorpayPaymentService paymentService;

    public PaymentController(RazorpayPaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    public CreateOrderResponse createOrder(@Valid @RequestBody CreateOrderRequest req) {
        return paymentService.createOrder(req.teamId());
    }

    @PostMapping("/verify")
    public PaymentRecordDto verifyPayment(@Valid @RequestBody VerifyPaymentRequest req) {
        return paymentService.verifyPayment(req);
    }

    @PostMapping("/failure")
    public PaymentRecordDto reportFailure(@Valid @RequestBody PaymentFailureRequest req) {
        return paymentService.recordFailure(req);
    }

    @PostMapping("/mock-complete")
    public PaymentRecordDto mockComplete(@Valid @RequestBody MockCompleteRequest req) {
        return paymentService.mockCompleteOrder(req);
    }
}
