package com.pharmacy.pms.config;

import com.pharmacy.pms.entity.*;
import com.pharmacy.pms.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final MedicineRepository medicineRepository;
    private final PrescriptionRepository prescriptionRepository;
    private final SupplierRepository supplierRepository;
    private final PurchaseRepository purchaseRepository;
    private final BillRepository billRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(UserRepository userRepository,
                           CategoryRepository categoryRepository,
                           MedicineRepository medicineRepository,
                           PrescriptionRepository prescriptionRepository,
                           SupplierRepository supplierRepository,
                           PurchaseRepository purchaseRepository,
                           BillRepository billRepository,
                           PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.medicineRepository = medicineRepository;
        this.prescriptionRepository = prescriptionRepository;
        this.supplierRepository = supplierRepository;
        this.purchaseRepository = purchaseRepository;
        this.billRepository = billRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        User admin = createUser("Dr. Bikram Barik", "admin", "admin@medcorepms.com", "admin123", "+91-9876543210", Role.ADMIN);
        User pharmacist = createUser("Priya Sharma (RPh)", "pharmacist", "pharmacist@medcorepms.com", "pharma123", "+91-9876543211", Role.PHARMACIST);
        User customer = createUser("Arjun Mehta", "customer", "arjun.mehta@example.com", "customer123", "+91-9811122233", Role.CUSTOMER);
        createUser("Sneha Nair (RPh)", "sneha.pharma", "sneha@medcorepms.com", "pharma123", "+91-9822233344", Role.PHARMACIST);

        Category c1 = createCategory("Analgesics & Antipyretics", "Pain relievers and fever reducers");
        Category c2 = createCategory("Antibiotics", "Prescription antibacterial medications");
        Category c3 = createCategory("Cardiovascular", "Blood pressure, cholesterol, and heart care");
        Category c4 = createCategory("Antidiabetics", "Blood glucose management therapies");
        Category c5 = createCategory("Gastrointestinal", "Antacids, PPIs, and digestive health");
        Category c6 = createCategory("Respiratory & Allergy", "Antihistamines, bronchodilators, and cough relief");
        Category c7 = createCategory("Vitamins & Supplements", "Multivitamins, minerals, and immunity boosters");

        LocalDate today = LocalDate.now();
        Medicine m1 = createMed("MED-1001", "Dolo 650mg Tablet", "Paracetamol", "Micro Labs Ltd", c1, "DL-2601A", 180, "32.50", today.plusDays(420), 30, false);
        Medicine m2 = createMed("MED-1002", "Augmentin 625 Duo", "Amoxicillin + Clavulanate", "GSK Pharma", c2, "AG-2604B", 65, "224.00", today.plusDays(300), 20, true);
        Medicine m3 = createMed("MED-1003", "Azithral 500mg Tablet", "Azithromycin", "Alembic Pharma", c2, "AZ-2602C", 12, "118.00", today.plusDays(260), 25, true);
        Medicine m4 = createMed("MED-1004", "Telma 40mg Tablet", "Telmisartan", "Glenmark Pharma", c3, "TM-2605A", 95, "196.00", today.plusDays(390), 20, true);
        Medicine m5 = createMed("MED-1005", "Glycomet-GP 1 Tablet", "Glimepiride + Metformin", "USV Pvt Ltd", c4, "GM-2603D", 14, "148.50", today.plusDays(18), 20, true);
        Medicine m6 = createMed("MED-1006", "Pan-D Capsule", "Pantoprazole + Domperidone", "Alkem Labs", c5, "PD-2607E", 140, "210.00", today.plusDays(330), 25, false);
        Medicine m7 = createMed("MED-1007", "Montair LC Tablet", "Montelukast + Levocetirizine", "Cipla Ltd", c6, "ML-2608F", 8, "215.00", today.plusDays(24), 15, true);
        Medicine m8 = createMed("MED-1008", "Shelcal 500mg Tablet", "Calcium + Vitamin D3", "Torrent Pharma", c7, "SC-2609G", 220, "144.00", today.plusDays(500), 30, false);
        createMed("MED-1009", "Cetzine 10mg Tablet", "Cetirizine", "Dr. Reddy's Labs", c6, "CZ-2501X", 45, "22.00", today.minusDays(18), 20, false);
        createMed("MED-1010", "Cefixime 200mg DT", "Cefixime", "Lupin Ltd", c2, "CF-2502Y", 18, "108.00", today.minusDays(42), 15, true);
        Medicine m11 = createMed("MED-1011", "Becosules Capsule", "Vitamin B-Complex + C", "Pfizer Ltd", c7, "BC-2610H", 160, "54.00", today.plusDays(460), 25, false);
        Medicine m12 = createMed("MED-1012", "Ecosprin 75mg Tablet", "Aspirin", "USV Pvt Ltd", c3, "EC-2611J", 110, "8.50", today.plusDays(310), 30, false);

        Prescription rx1 = new Prescription();
        rx1.setPrescriptionCode("RX-2026-0001");
        rx1.setCustomer(customer);
        rx1.setCustomerName("Arjun Mehta");
        rx1.setCustomerPhone("+91-9811122233");
        rx1.setDoctorName("Dr. Rajesh Kulkarni (MD)");
        rx1.setIssueDate(today.minusDays(2));
        rx1.setStatus(PrescriptionStatus.VERIFIED);
        rx1.setRemarks("Verified dosage and signature against clinic stamp.");
        rx1.setVerifiedBy(pharmacist);
        rx1.setVerifiedAt(LocalDateTime.now().minusDays(1));
        addRxItem(rx1, m2, "1 tab twice daily", 10, "Take after meals for 5 days");
        addRxItem(rx1, m4, "1 tab every morning", 30, "Monitor BP weekly");
        prescriptionRepository.save(rx1);

        Prescription rx2 = new Prescription();
        rx2.setPrescriptionCode("RX-2026-0002");
        rx2.setCustomerName("Kavita Verma");
        rx2.setCustomerPhone("+91-9833344455");
        rx2.setDoctorName("Dr. Ananya Sen (MBBS)");
        rx2.setIssueDate(today);
        rx2.setStatus(PrescriptionStatus.PENDING);
        rx2.setRemarks("Awaiting pharmacist review for antibiotic course.");
        addRxItem(rx2, m3, "1 tab once daily", 5, "Complete full 5-day course");
        addRxItem(rx2, m7, "1 tab at bedtime", 10, "Avoid driving if drowsy");
        prescriptionRepository.save(rx2);

        Prescription rx3 = new Prescription();
        rx3.setPrescriptionCode("RX-2026-0003");
        rx3.setCustomerName("Rohan Das");
        rx3.setCustomerPhone("+91-9844455566");
        rx3.setDoctorName("Dr. S. Chakraborty");
        rx3.setIssueDate(today.minusDays(5));
        rx3.setStatus(PrescriptionStatus.REJECTED);
        rx3.setRemarks("Doctor registration number illegible; requested fresh Rx.");
        rx3.setVerifiedBy(pharmacist);
        rx3.setVerifiedAt(LocalDateTime.now().minusDays(4));
        addRxItem(rx3, m5, "1 tab before breakfast", 15, "Requires valid physician stamp");
        prescriptionRepository.save(rx3);

        Supplier s1 = createSupplier("MedLine Wholesale Distributors", "Suresh Agarwal", "orders@medlinewholesale.in", "+91-9820011223", "Plot 42, Pharma Industrial Estate, Pune", "27AABCM1234F1Z5");
        Supplier s2 = createSupplier("Apollo Care Supply Chain", "Meera Krishnan", "supply@apollocaresc.com", "+91-9840022334", "18 Greams Road, Chennai", "33AAACA5678K1Z2");
        createSupplier("LifeShield Pharma Agencies", "Vikram Patel", "dispatch@lifeshieldpharma.in", "+91-9898033445", "SG Highway Medical Hub, Ahmedabad", "24AAACL9012M1Z8");

        Purchase p1 = new Purchase();
        p1.setPurchaseNumber("PO-2026-0001");
        p1.setSupplier(s1);
        p1.setInvoiceNumber("SUP-INV-8841");
        p1.setOrderDate(today.minusDays(14));
        p1.setReceivedDate(today.minusDays(12));
        p1.setStatus(PurchaseStatus.RECEIVED);
        p1.setTotalAmount(new BigDecimal("18400.00"));
        p1.setNotes("Monthly analgesic and GI replenishment");
        p1.setCreatedBy(admin);
        addPurchaseItem(p1, m1, 200, "22.00", "4400.00");
        addPurchaseItem(p1, m6, 100, "140.00", "14000.00");
        purchaseRepository.save(p1);

        Purchase p2 = new Purchase();
        p2.setPurchaseNumber("PO-2026-0002");
        p2.setSupplier(s2);
        p2.setInvoiceNumber("SUP-INV-8910");
        p2.setOrderDate(today.minusDays(3));
        p2.setStatus(PurchaseStatus.ORDERED);
        p2.setTotalAmount(new BigDecimal("14250.20"));
        p2.setNotes("Urgent antibiotic & respiratory restock");
        p2.setCreatedBy(admin);
        addPurchaseItem(p2, m3, 50, "85.00", "4250.00");
        addPurchaseItem(p2, m7, 60, "166.67", "10000.20");
        purchaseRepository.save(p2);

        LocalDateTime now = LocalDateTime.now();
        saveBill("INV-2026-0001", customer, "Arjun Mehta", "+91-9811122233", rx1, pharmacist,
                "1121.00", "20.00", "55.05", "1156.05", PaymentMode.UPI, now,
                List.of(new SeedBillItem(m2, 2), new SeedBillItem(m4, 3), new SeedBillItem(m12, 10)));
        saveBill("INV-2026-0002", null, "Deepak Joshi", "+91-9765432100", null, pharmacist,
                "480.50", "0.00", "24.03", "504.53", PaymentMode.CASH, now,
                List.of(new SeedBillItem(m1, 5), new SeedBillItem(m6, 1), new SeedBillItem(m11, 2)));
        saveBill("INV-2026-0003", null, "Neha Kapoor", "+91-9871122334", null, admin,
                "864.00", "0.00", "43.20", "907.20", PaymentMode.CARD, now.minusDays(6),
                List.of(new SeedBillItem(m8, 6)));
        saveBill("INV-2026-0004", customer, "Arjun Mehta", "+91-9811122233", rx1, pharmacist,
                "1400.00", "50.00", "67.50", "1417.50", PaymentMode.UPI, now.minusDays(35),
                List.of(new SeedBillItem(m4, 5), new SeedBillItem(m6, 2)));
        saveBill("INV-2026-0005", null, "Sunita Rao", "+91-9880011223", null, pharmacist,
                "901.00", "0.00", "45.05", "946.05", PaymentMode.CARD, now.minusDays(65),
                List.of(new SeedBillItem(m1, 10), new SeedBillItem(m8, 4)));
        saveBill("INV-2026-0006", null, "Manish Tiwari", "+91-9911223344", null, admin,
                "1680.00", "80.00", "80.00", "1680.00", PaymentMode.CASH, now.minusDays(95),
                List.of(new SeedBillItem(m6, 8)));
    }

    private User createUser(String fullName, String username, String email, String rawPassword, String phone, Role role) {
        User u = new User();
        u.setFullName(fullName);
        u.setUsername(username);
        u.setEmail(email);
        u.setPasswordHash(passwordEncoder.encode(rawPassword));
        u.setPhone(phone);
        u.setRole(role);
        u.setActive(true);
        return userRepository.save(u);
    }

    private Category createCategory(String name, String desc) {
        Category c = new Category();
        c.setName(name);
        c.setDescription(desc);
        return categoryRepository.save(c);
    }

    private Medicine createMed(String code, String name, String generic, String mfg, Category cat,
                               String batch, int qty, String price, LocalDate expiry, int reorder, boolean rx) {
        Medicine m = new Medicine();
        m.setMedicineCode(code);
        m.setName(name);
        m.setGenericName(generic);
        m.setManufacturer(mfg);
        m.setCategory(cat);
        m.setBatchNumber(batch);
        m.setQuantity(qty);
        m.setPrice(new BigDecimal(price));
        m.setExpiryDate(expiry);
        m.setReorderLevel(reorder);
        m.setPrescriptionRequired(rx);
        return medicineRepository.save(m);
    }

    private void addRxItem(Prescription rx, Medicine m, String dosage, int qty, String instr) {
        PrescriptionItem item = new PrescriptionItem();
        item.setPrescription(rx);
        item.setMedicine(m);
        item.setDosage(dosage);
        item.setPrescribedQuantity(qty);
        item.setInstructions(instr);
        rx.getItems().add(item);
    }

    private Supplier createSupplier(String name, String contact, String email, String phone, String address, String gst) {
        Supplier s = new Supplier();
        s.setName(name);
        s.setContactPerson(contact);
        s.setEmail(email);
        s.setPhone(phone);
        s.setAddress(address);
        s.setGstNumber(gst);
        s.setActive(true);
        return supplierRepository.save(s);
    }

    private void addPurchaseItem(Purchase p, Medicine m, int qty, String cost, String total) {
        PurchaseItem item = new PurchaseItem();
        item.setPurchase(p);
        item.setMedicine(m);
        item.setQuantity(qty);
        item.setUnitCost(new BigDecimal(cost));
        item.setLineTotal(new BigDecimal(total));
        p.getItems().add(item);
    }

    private record SeedBillItem(Medicine medicine, int qty) {}

    private void saveBill(String inv, User customer, String custName, String phone, Prescription rx, User staff,
                          String sub, String disc, String tax, String total, PaymentMode mode, LocalDateTime billedAt,
                          List<SeedBillItem> items) {
        Bill b = new Bill();
        b.setInvoiceNumber(inv);
        b.setCustomer(customer);
        b.setCustomerName(custName);
        b.setCustomerPhone(phone);
        b.setPrescription(rx);
        b.setBilledBy(staff);
        b.setSubtotal(new BigDecimal(sub));
        b.setDiscount(new BigDecimal(disc));
        b.setTax(new BigDecimal(tax));
        b.setTotalAmount(new BigDecimal(total));
        b.setPaymentMode(mode);
        b.setPaymentStatus(PaymentStatus.PAID);
        b.setBilledAt(billedAt);
        for (SeedBillItem row : items) {
            Medicine m = row.medicine();
            int qty = row.qty();
            BillItem bi = new BillItem();
            bi.setBill(b);
            bi.setMedicine(m);
            bi.setMedicineName(m.getName());
            bi.setBatchNumber(m.getBatchNumber());
            bi.setQuantity(qty);
            bi.setUnitPrice(m.getPrice());
            bi.setLineTotal(m.getPrice().multiply(BigDecimal.valueOf(qty)));
            b.getItems().add(bi);
        }
        billRepository.save(b);
    }
}
