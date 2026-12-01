package com.pharmacy.pms.service;

import com.pharmacy.pms.dto.BillDtos.BillResponse;
import com.pharmacy.pms.dto.DashboardDtos.CategoryInventoryPoint;
import com.pharmacy.pms.dto.DashboardDtos.MonthlySalesPoint;
import com.pharmacy.pms.dto.MedicineDtos.MedicineResponse;
import com.pharmacy.pms.dto.PurchaseDtos.PurchaseResponse;
import com.pharmacy.pms.dto.ReportDtos.*;
import com.pharmacy.pms.entity.Bill;
import com.pharmacy.pms.entity.Medicine;
import com.pharmacy.pms.entity.PaymentMode;
import com.pharmacy.pms.repository.BillRepository;
import com.pharmacy.pms.repository.MedicineRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.*;

@Service
public class ReportService {

    private final BillRepository billRepository;
    private final MedicineRepository medicineRepository;
    private final BillService billService;
    private final MedicineService medicineService;
    private final PurchaseService purchaseService;
    private final int nearExpiryDays;

    public ReportService(BillRepository billRepository,
                         MedicineRepository medicineRepository,
                         BillService billService,
                         MedicineService medicineService,
                         PurchaseService purchaseService,
                         @Value("${app.alerts.near-expiry-days:30}") int nearExpiryDays) {
        this.billRepository = billRepository;
        this.medicineRepository = medicineRepository;
        this.billService = billService;
        this.medicineService = medicineService;
        this.purchaseService = purchaseService;
        this.nearExpiryDays = nearExpiryDays;
    }

    @Transactional(readOnly = true)
    public DailySalesReport getDailySalesReport(LocalDate date) {
        LocalDate target = date != null ? date : LocalDate.now();
        LocalDateTime start = target.atStartOfDay();
        LocalDateTime end = target.plusDays(1).atStartOfDay();

        List<Bill> bills = billRepository.findBillsBetweenWithItems(start, end);
        BigDecimal totalRevenue = bills.stream()
                .map(Bill::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> byMode = aggregateByPaymentMode(bills);
        List<BillResponse> txs = bills.stream().map(billService::toResponse).toList();

        return new DailySalesReport(target, bills.size(), totalRevenue, byMode, txs);
    }

    @Transactional(readOnly = true)
    public MonthlySalesReport getMonthlySalesReport(Integer year, Integer month) {
        LocalDate now = LocalDate.now();
        int targetYear = year != null ? year : now.getYear();
        int targetMonth = month != null ? month : now.getMonthValue();
        YearMonth ym = YearMonth.of(targetYear, targetMonth);

        LocalDateTime start = ym.atDay(1).atStartOfDay();
        LocalDateTime end = ym.plusMonths(1).atDay(1).atStartOfDay();

        List<Bill> bills = billRepository.findBillsBetweenWithItems(start, end);
        BigDecimal totalRevenue = bills.stream()
                .map(Bill::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> byMode = aggregateByPaymentMode(bills);

        Map<LocalDate, BigDecimal> revByDay = new LinkedHashMap<>();
        Map<LocalDate, Long> countByDay = new LinkedHashMap<>();
        for (int d = 1; d <= ym.lengthOfMonth(); d++) {
            LocalDate day = ym.atDay(d);
            revByDay.put(day, BigDecimal.ZERO);
            countByDay.put(day, 0L);
        }
        for (Bill bill : bills) {
            LocalDate day = bill.getBilledAt().toLocalDate();
            revByDay.computeIfPresent(day, (k, v) -> v.add(bill.getTotalAmount()));
            countByDay.computeIfPresent(day, (k, v) -> v + 1);
        }

        List<MonthlySalesPoint> dailyBreakdown = revByDay.entrySet().stream()
                .map(e -> new MonthlySalesPoint(
                        String.valueOf(e.getKey().getDayOfMonth()),
                        e.getValue(),
                        countByDay.get(e.getKey())))
                .toList();

        List<BillResponse> txs = bills.stream().map(billService::toResponse).toList();
        return new MonthlySalesReport(targetYear, targetMonth, bills.size(), totalRevenue, byMode, dailyBreakdown, txs);
    }

    @Transactional(readOnly = true)
    public InventoryReport getInventoryReport() {
        List<Medicine> meds = medicineRepository.findAllWithCategory();
        long totalUnits = meds.stream().mapToLong(Medicine::getQuantity).sum();
        BigDecimal totalValue = meds.stream()
                .map(m -> m.getPrice().multiply(BigDecimal.valueOf(m.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, long[]> byCat = new LinkedHashMap<>();
        for (Medicine m : meds) {
            long[] pair = byCat.computeIfAbsent(m.getCategory().getName(), k -> new long[]{0L, 0L});
            pair[0] += 1;
            pair[1] += m.getQuantity();
        }
        List<CategoryInventoryPoint> catBreakdown = byCat.entrySet().stream()
                .map(e -> new CategoryInventoryPoint(e.getKey(), e.getValue()[0], e.getValue()[1]))
                .toList();

        List<MedicineResponse> medDtos = meds.stream().map(medicineService::toResponse).toList();
        return new InventoryReport(meds.size(), totalUnits, totalValue, catBreakdown, medDtos);
    }

    @Transactional(readOnly = true)
    public List<MedicineResponse> getLowStockReport() {
        return medicineRepository.findLowStockMedicines().stream()
                .map(medicineService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ExpiryReport getExpiryReport() {
        LocalDate today = LocalDate.now();
        LocalDate threshold = today.plusDays(nearExpiryDays);
        List<MedicineResponse> expired = medicineRepository.findExpiredMedicines(today).stream()
                .map(medicineService::toResponse)
                .toList();
        List<MedicineResponse> nearExpiry = medicineRepository.findNearExpiryMedicines(today, threshold).stream()
                .map(medicineService::toResponse)
                .toList();
        return new ExpiryReport(nearExpiryDays, expired.size(), nearExpiry.size(), expired, nearExpiry);
    }

    @Transactional(readOnly = true)
    public List<PurchaseResponse> getPurchaseHistoryReport() {
        return purchaseService.searchPurchases(null, null, null);
    }

    @Transactional(readOnly = true)
    public List<BillResponse> getTransactionHistoryReport() {
        return billRepository.searchBills(null, null, null).stream()
                .map(billService::toResponse)
                .toList();
    }

    private Map<String, BigDecimal> aggregateByPaymentMode(List<Bill> bills) {
        Map<String, BigDecimal> byMode = new LinkedHashMap<>();
        for (PaymentMode mode : PaymentMode.values()) {
            byMode.put(mode.name(), BigDecimal.ZERO);
        }
        for (Bill bill : bills) {
            String key = bill.getPaymentMode().name();
            byMode.put(key, byMode.getOrDefault(key, BigDecimal.ZERO).add(bill.getTotalAmount()));
        }
        return byMode;
    }
}
