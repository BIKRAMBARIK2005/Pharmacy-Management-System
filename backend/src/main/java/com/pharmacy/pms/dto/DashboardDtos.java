package com.pharmacy.pms.dto;

import java.math.BigDecimal;
import java.util.List;

public final class DashboardDtos {
    private DashboardDtos() {}

    public record MonthlySalesPoint(
            String month,
            BigDecimal revenue,
            long transactions
    ) {}

    public record CategoryInventoryPoint(
            String category,
            long medicineCount,
            long totalUnits
    ) {}

    public record DashboardResponse(
            long totalMedicines,
            long totalCategories,
            long totalSalesCount,
            BigDecimal totalRevenue,
            BigDecimal todayRevenue,
            long todaySalesCount,
            long lowStockCount,
            long expiredCount,
            long nearExpiryCount,
            long pendingPrescriptionsCount,
            List<MedicineDtos.MedicineResponse> lowStockMedicines,
            List<MedicineDtos.MedicineResponse> expiredMedicines,
            List<MedicineDtos.MedicineResponse> nearExpiryMedicines,
            List<BillDtos.BillResponse> recentTransactions,
            List<MonthlySalesPoint> monthlySales,
            List<CategoryInventoryPoint> inventoryOverview
    ) {}
}
