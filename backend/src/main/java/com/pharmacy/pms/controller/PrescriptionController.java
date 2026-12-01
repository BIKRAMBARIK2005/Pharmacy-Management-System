package com.pharmacy.pms.controller;

import com.pharmacy.pms.dto.PrescriptionDtos.*;
import com.pharmacy.pms.entity.PrescriptionStatus;
import com.pharmacy.pms.service.PrescriptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/prescriptions")
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    public PrescriptionController(PrescriptionService prescriptionService) {
        this.prescriptionService = prescriptionService;
    }

    @GetMapping
    public ResponseEntity<List<PrescriptionResponse>> searchPrescriptions(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) PrescriptionStatus status,
            Authentication authentication) {
        return ResponseEntity.ok(prescriptionService.searchPrescriptions(keyword, status, authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PrescriptionResponse> getById(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(prescriptionService.getById(id, authentication.getName()));
    }

    @PostMapping
    public ResponseEntity<PrescriptionResponse> submit(@Valid @RequestBody PrescriptionRequest request,
                                                       Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(prescriptionService.submit(request, authentication.getName()));
    }

    @PostMapping("/{id}/verify")
    @PreAuthorize("hasRole('PHARMACIST')")
    public ResponseEntity<PrescriptionResponse> verify(@PathVariable Long id,
                                                       @RequestBody(required = false) PrescriptionDecisionRequest decision,
                                                       Authentication authentication) {
        return ResponseEntity.ok(prescriptionService.verify(id, decision, authentication.getName()));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasRole('PHARMACIST')")
    public ResponseEntity<PrescriptionResponse> reject(@PathVariable Long id,
                                                       @Valid @RequestBody PrescriptionDecisionRequest decision,
                                                       Authentication authentication) {
        return ResponseEntity.ok(prescriptionService.reject(id, decision, authentication.getName()));
    }
}
