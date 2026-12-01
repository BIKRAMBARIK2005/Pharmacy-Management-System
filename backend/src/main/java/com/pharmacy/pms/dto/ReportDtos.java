package com.pharmacy.pms.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public final class ReportDtos {
    private ReportDtos() {}

    public record DailySalesReport(
            LocalDate date,
            long transactionCount,
            BigDecimal totalRevenue,
            Map<String, BigDecimal> revenueByPaymentMode,
            List<BillDtos.BillResponse> transactions
    ) {}

    public record MonthlySalesReport(
            int year,
            int month,
            long transactionCount,
            BigDecimal totalRevenue,
            Map<String, BigDecimal> revenueByPaymentMode,
            List<DashboardDtos.MonthlySalesPoint> dailyBreakdown,
            List<BillDtos.BillResponse> transactions
    ) {}

    public record InventoryReport(
            long totalSkus,
            long totalUnits,
            BigDecimal totalStockValue,
            List<DashboardDtos.CategoryInventoryPoint> categoryBreakdown,
            List<MedicineDtos.MedicineResponse> medicines
    ) {}

    public record ExpiryReport(
            int nearExpiryDaysThreshold,
            long expiredCount,
            long nearExpiryCount,
            List<MedicineDtos.MedicineResponse> expiredMedicines,
            List<MedicineDtos.MedicineResponse> nearExpiryMedicines
    ) {}
}
