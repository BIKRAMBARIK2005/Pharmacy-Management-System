package com.pharmacy.pms.controller;

import com.pharmacy.pms.dto.BillDtos.*;
import com.pharmacy.pms.entity.PaymentMode;
import com.pharmacy.pms.service.BillService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bills")
public class BillController {

    private final BillService billService;

    public BillController(BillService billService) {
        this.billService = billService;
    }

    @GetMapping
    public ResponseEntity<List<BillResponse>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) PaymentMode paymentMode,
            Authentication authentication) {
        return ResponseEntity.ok(billService.searchBills(keyword, paymentMode, authentication.getName()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BillResponse> getById(@PathVariable Long id, Authentication authentication) {
        return ResponseEntity.ok(billService.getById(id, authentication.getName()));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST')")
    public ResponseEntity<BillResponse> create(@Valid @RequestBody BillRequest request,
                                               Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(billService.createBill(request, authentication.getName()));
    }
}
