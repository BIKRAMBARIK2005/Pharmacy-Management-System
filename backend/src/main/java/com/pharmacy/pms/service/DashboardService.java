package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.BillDtos.BillResponse;
import com.pharmacy.pms.dto.DashboardDtos.*;
import com.pharmacy.pms.dto.MedicineDtos.MedicineResponse;
import com.pharmacy.pms.entity.Bill;
import com.pharmacy.pms.entity.Medicine;
import com.pharmacy.pms.entity.PrescriptionStatus;
import com.pharmacy.pms.repository.BillRepository;
import com.pharmacy.pms.repository.CategoryRepository;
import com.pharmacy.pms.repository.MedicineRepository;
import com.pharmacy.pms.repository.PrescriptionRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class DashboardService {

    private final MedicineRepository medicineRepository;
    private final CategoryRepository categoryRepository;
    private final BillRepository billRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final MedicineService medicineService;
    private final BillService billService;
    private final int nearExpiryDays;

    public DashboardService(MedicineRepository medicineRepository,
                            CategoryRepository categoryRepository,
                            BillRepository billRepository,
                            PrescriptionRepository prescriptionRepository,
                            MedicineService medicineService,
                            BillService billService,
                            @Value("${app.alerts.near-expiry-days:30}") int nearExpiryDays) {
        this.medicineRepository = medicineRepository;
        this.categoryRepository = categoryRepository;
        this.billRepository = billRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.medicineService = medicineService;
        this.billService = billService;
        this.nearExpiryDays = nearExpiryDays;
    }

    @Transactional(readOnly = true)
    public DashboardResponse getDashboardData() {
        LocalDate today = LocalDate.now();
        LocalDate threshold = today.plusDays(nearExpiryDays);
        LocalDateTime startOfDay = today.atStartOfDay();
        LocalDateTime endOfDay = today.plusDays(1).atStartOfDay();

        long totalMedicines = medicineRepository.count();
        long totalCategories = categoryRepository.count();
        long totalSalesCount = billRepository.count();
        BigDecimal totalRevenue = Optional.ofNullable(billRepository.sumTotalRevenue()).orElse(BigDecimal.ZERO);
        BigDecimal todayRevenue = Optional.ofNullable(billRepository.sumRevenueBetween(startOfDay, endOfDay)).orElse(BigDecimal.ZERO);
        long todaySalesCount = billRepository.countBillsBetween(startOfDay, endOfDay);

        List<MedicineResponse> lowStock = medicineRepository.findLowStockMedicines().stream()
                .map(medicineService::toResponse)
                .toList();
        List<MedicineResponse> expired = medicineRepository.findExpiredMedicines(today).stream()
                .map(medicineService::toResponse)
                .toList();
        List<MedicineResponse> nearExpiry = medicineRepository.findNearExpiryMedicines(today, threshold).stream()
                .map(medicineService::toResponse)
                .toList();

        long pendingRx = prescriptionRepository.countByStatus(PrescriptionStatus.PENDING);

        List<BillResponse> recentTransactions = billRepository.searchBills(null, null, null).stream()
                .limit(6)
                .map(billService::toResponse)
                .toList();

        List<MonthlySalesPoint> monthlySales = buildMonthlySalesChart(today);
        List<CategoryInventoryPoint> inventoryOverview = buildInventoryOverview();

        return new DashboardResponse(
                totalMedicines,
                totalCategories,
                totalSalesCount,
                totalRevenue,
                todayRevenue,
                todaySalesCount,
                lowStock.size(),
                expired.size(),
                nearExpiry.size(),
                pendingRx,
                lowStock,
                expired,
                nearExpiry,
                recentTransactions,
                monthlySales,
                inventoryOverview
        );
    }

    private List<MonthlySalesPoint> buildMonthlySalesChart(LocalDate today) {
        YearMonth currentMonth = YearMonth.from(today);
        YearMonth startMonth = currentMonth.minusMonths(5);
        LocalDateTime since = startMonth.atDay(1).atStartOfDay();

        List<Bill> bills = billRepository.findByBilledAtGreaterThanEqualOrderByBilledAtAsc(since);

        Map<YearMonth, BigDecimal> revenueByMonth = new LinkedHashMap<>();
        Map<YearMonth, Long> countByMonth = new LinkedHashMap<>();
        for (int i = 0; i < 6; i++) {
            YearMonth ym = startMonth.plusMonths(i);
            revenueByMonth.put(ym, BigDecimal.ZERO);
            countByMonth.put(ym, 0L);
        }

        for (Bill bill : bills) {
            YearMonth ym = YearMonth.from(bill.getBilledAt());
            if (revenueByMonth.containsKey(ym)) {
                revenueByMonth.put(ym, revenueByMonth.get(ym).add(bill.getTotalAmount()));
                countByMonth.put(ym, countByMonth.get(ym) + 1);
            }
        }

        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yyyy");
        List<MonthlySalesPoint> result = new ArrayList<>();
        for (YearMonth ym : revenueByMonth.keySet()) {
            result.add(new MonthlySalesPoint(ym.format(fmt), revenueByMonth.get(ym), countByMonth.get(ym)));
        }
        return result;
    }

    private List<CategoryInventoryPoint> buildInventoryOverview() {
        List<Medicine> allMedicines = medicineRepository.findAllWithCategory();
        Map<String, long[]> stats = new LinkedHashMap<>();
        for (Medicine m : allMedicines) {
            String catName = m.getCategory().getName();
            long[] pair = stats.computeIfAbsent(catName, k -> new long[]{0L, 0L});
            pair[0] += 1;
            pair[1] += m.getQuantity();
        }
        return stats.entrySet().stream()
                .map(e -> new CategoryInventoryPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();
    }
}
