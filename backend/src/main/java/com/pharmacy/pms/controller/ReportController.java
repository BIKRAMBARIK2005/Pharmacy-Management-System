package com.pharmacy.pms.controller;

import com.pharmacy.pms.dto.BillDtos.BillResponse;
import com.pharmacy.pms.dto.MedicineDtos.MedicineResponse;
import com.pharmacy.pms.dto.PurchaseDtos.PurchaseResponse;
import com.pharmacy.pms.dto.ReportDtos.*;
import com.pharmacy.pms.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
@PreAuthorize("hasAnyRole('ADMIN', 'PHARMACIST')")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/daily-sales")
    public ResponseEntity<DailySalesReport> dailySales(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return ResponseEntity.ok(reportService.getDailySalesReport(date));
    }

    @GetMapping("/monthly-sales")
    public ResponseEntity<MonthlySalesReport> monthlySales(
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) Integer month) {
        return ResponseEntity.ok(reportService.getMonthlySalesReport(year, month));
    }

    @GetMapping("/inventory")
    public ResponseEntity<InventoryReport> inventory() {
        return ResponseEntity.ok(reportService.getInventoryReport());
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<MedicineResponse>> lowStock() {
        return ResponseEntity.ok(reportService.getLowStockReport());
    }

    @GetMapping("/expiry")
    public ResponseEntity<ExpiryReport> expiry() {
        return ResponseEntity.ok(reportService.getExpiryReport());
    }

    @GetMapping("/purchases")
    public ResponseEntity<List<PurchaseResponse>> purchases() {
        return ResponseEntity.ok(reportService.getPurchaseHistoryReport());
    }

    @GetMapping("/transactions")
    public ResponseEntity<List<BillResponse>> transactions() {
        return ResponseEntity.ok(reportService.getTransactionHistoryReport());
    }
}
