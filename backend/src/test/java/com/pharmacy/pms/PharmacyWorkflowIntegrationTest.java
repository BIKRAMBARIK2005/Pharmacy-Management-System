package com.pharmacy.pms;

import com.pharmacy.pms.entity.Medicine;
import com.pharmacy.pms.entity.PrescriptionStatus;
import com.pharmacy.pms.repository.MedicineRepository;
import com.pharmacy.pms.repository.PrescriptionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@ActiveProfiles("test")
class PharmacyWorkflowIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MedicineRepository medicineRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setup() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    private String loginAndGetToken(String username, String password) throws Exception {
        String body = """
                {"username":"%s","password":"%s"}
                """.formatted(username, password);
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void test1_to_4_medicineCrudAndSearch() throws Exception {
        String adminToken = loginAndGetToken("admin", "admin123");

        String createBody = """
                {
                  "name": "Paracip 500mg Test",
                  "genericName": "Paracetamol",
                  "manufacturer": "Cipla",
                  "categoryId": 1,
                  "batchNumber": "PC-9901",
                  "quantity": 50,
                  "price": 25.00,
                  "expiryDate": "%s",
                  "reorderLevel": 10,
                  "prescriptionRequired": false
                }
                """.formatted(LocalDate.now().plusDays(180));

        // 1. Add medicine
        MvcResult created = mockMvc.perform(post("/api/medicines")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Paracip 500mg Test"))
                .andReturn();

        long medId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // 4. Search medicines
        mockMvc.perform(get("/api/medicines").param("keyword", "Paracip")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(medId));

        // 2. Update medicine
        String updateBody = """
                {
                  "name": "Paracip 500mg Updated",
                  "genericName": "Paracetamol",
                  "manufacturer": "Cipla",
                  "categoryId": 1,
                  "batchNumber": "PC-9901",
                  "quantity": 75,
                  "price": 28.00,
                  "expiryDate": "%s",
                  "reorderLevel": 15,
                  "prescriptionRequired": false
                }
                """.formatted(LocalDate.now().plusDays(180));

        mockMvc.perform(put("/api/medicines/" + medId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Paracip 500mg Updated"))
                .andExpect(jsonPath("$.quantity").value(75));

        // 3. Delete medicine
        mockMvc.perform(delete("/api/medicines/" + medId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        assertFalse(medicineRepository.findById(medId).isPresent());
    }

    @Test
    void test5_and_6_detectLowStockAndExpiredMedicines() throws Exception {
        String token = loginAndGetToken("pharmacist", "pharma123");

        mockMvc.perform(get("/api/medicines/alerts")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lowStockMedicines", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.expiredMedicines", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$.nearExpiryMedicines", hasSize(greaterThanOrEqualTo(1))));
    }

    @Test
    void test7_to_9_prescriptionSubmissionVerificationAndAuthorization() throws Exception {
        String customerToken = loginAndGetToken("customer", "customer123");
        String adminToken = loginAndGetToken("admin", "admin123");
        String pharmaToken = loginAndGetToken("pharmacist", "pharma123");

        // 7. Customer submits prescription for Augmentin (ID 2, rxRequired=true)
        String rxPayload = """
                {
                  "customerName": "Arjun Mehta",
                  "customerPhone": "+91-9811122233",
                  "doctorName": "Dr. Kavita Rao",
                  "issueDate": "%s",
                  "remarks": "Fever and throat infection",
                  "items": [
                    { "medicineId": 2, "dosage": "1 tab BD", "prescribedQuantity": 4, "instructions": "After food" }
                  ]
                }
                """.formatted(LocalDate.now());

        MvcResult rxRes = mockMvc.perform(post("/api/prescriptions")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rxPayload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andReturn();

        long rxId = objectMapper.readTree(rxRes.getResponse().getContentAsString()).get("id").asLong();

        // 9a. Only authorized pharmacist can verify (customer and admin must be rejected with 403)
        mockMvc.perform(post("/api/prescriptions/" + rxId + "/verify")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\":\"Self verify attempt\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/prescriptions/" + rxId + "/verify")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\":\"Admin verify attempt\"}"))
                .andExpect(status().isForbidden());

        // 9b. Cannot sell prescription-required medicine with unverified prescription
        String unverifiedSale = """
                {
                  "customerName": "Arjun Mehta",
                  "prescriptionId": %d,
                  "paymentMode": "CASH",
                  "items": [{ "medicineId": 2, "quantity": 1 }]
                }
                """.formatted(rxId);

        mockMvc.perform(post("/api/bills")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(unverifiedSale))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("not verified")));

        // 8. Pharmacist verifies prescription
        mockMvc.perform(post("/api/prescriptions/" + rxId + "/verify")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\":\"Checked doctor seal and dosage\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VERIFIED"));

        assertEquals(PrescriptionStatus.VERIFIED, prescriptionRepository.findById(rxId).orElseThrow().getStatus());
    }

    @Test
    void test10_to_15_salesValidationBillingAndStockDeduction() throws Exception {
        String pharmaToken = loginAndGetToken("pharmacist", "pharma123");

        // 11. Prevent insufficient-stock sale (Med 3 Azithral has 12 units)
        String overStockSale = """
                {
                  "customerName": "Walk-in Patient",
                  "prescriptionId": 1,
                  "paymentMode": "CASH",
                  "items": [{ "medicineId": 3, "quantity": 500 }]
                }
                """;
        mockMvc.perform(post("/api/bills")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(overStockSale))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Insufficient stock")));

        // 12. Prevent expired-medicine sale (Med 9 Cetzine is expired)
        String expiredSale = """
                {
                  "customerName": "Walk-in Patient",
                  "paymentMode": "CASH",
                  "items": [{ "medicineId": 9, "quantity": 1 }]
                }
                """;
        mockMvc.perform(post("/api/bills")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(expiredSale))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("expired medicine")));

        // 10, 13, 14, 15. Process valid sale, calculate bill, generate invoice, deduct stock
        Medicine doloBefore = medicineRepository.findById(1L).orElseThrow();
        int initialQty = doloBefore.getQuantity();

        String validSale = """
                {
                  "customerName": "Suresh Verma",
                  "customerPhone": "+91-9876500001",
                  "discount": 5.00,
                  "taxPercent": 10.00,
                  "paymentMode": "UPI",
                  "items": [{ "medicineId": 1, "quantity": 4 }]
                }
                """;
        // Dolo 650mg = 32.50 * 4 = 130.00; discount 5.00 => 125.00; tax 10% => 12.50; total = 137.50
        mockMvc.perform(post("/api/bills")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validSale))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.invoiceNumber", startsWith("INV-")))
                .andExpect(jsonPath("$.subtotal").value(130.0))
                .andExpect(jsonPath("$.discount").value(5.0))
                .andExpect(jsonPath("$.tax").value(12.5))
                .andExpect(jsonPath("$.totalAmount").value(137.5));

        Medicine doloAfter = medicineRepository.findById(1L).orElseThrow();
        assertEquals(initialQty - 4, doloAfter.getQuantity());
    }

    @Test
    void test16_and_17_purchaseOrderAndStockReceipt() throws Exception {
        String adminToken = loginAndGetToken("admin", "admin123");
        int beforeQty = medicineRepository.findById(8L).orElseThrow().getQuantity();

        String poBody = """
                {
                  "supplierId": 1,
                  "invoiceNumber": "SUP-TEST-9001",
                  "notes": "Integration test restock",
                  "receiveImmediately": false,
                  "items": [
                    { "medicineId": 8, "quantity": 25, "unitCost": 100.00 }
                  ]
                }
                """;

        // 16. Create purchase order (ORDERED)
        MvcResult poRes = mockMvc.perform(post("/api/purchases")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(poBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("ORDERED"))
                .andExpect(jsonPath("$.totalAmount").value(2500.0))
                .andReturn();

        long poId = objectMapper.readTree(poRes.getResponse().getContentAsString()).get("id").asLong();
        assertEquals(beforeQty, medicineRepository.findById(8L).orElseThrow().getQuantity());

        // 17. Receive purchase order and verify automatic stock addition
        mockMvc.perform(post("/api/purchases/" + poId + "/receive")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RECEIVED"));

        assertEquals(beforeQty + 25, medicineRepository.findById(8L).orElseThrow().getQuantity());
    }

    @Test
    void testDashboardUsersSuppliersAndReportsEndpoints() throws Exception {
        String adminToken = loginAndGetToken("admin", "admin123");
        String pharmaToken = loginAndGetToken("pharmacist", "pharma123");

        // Dashboard metrics come from DB
        mockMvc.perform(get("/api/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalMedicines", greaterThanOrEqualTo(10)))
                .andExpect(jsonPath("$.totalCategories", greaterThanOrEqualTo(7)))
                .andExpect(jsonPath("$.monthlySales", hasSize(6)));

        // Users endpoint restricted to ADMIN (403 for Pharmacist)
        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + pharmaToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/users")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(4))));

        // Suppliers search & create
        mockMvc.perform(get("/api/suppliers")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(3))));

        // All 7 reports endpoints
        mockMvc.perform(get("/api/reports/daily-sales").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactionCount", greaterThanOrEqualTo(0)));

        mockMvc.perform(get("/api/reports/monthly-sales").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dailyBreakdown", not(empty())));

        mockMvc.perform(get("/api/reports/inventory").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalSkus", greaterThanOrEqualTo(10)));

        mockMvc.perform(get("/api/reports/low-stock").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/reports/expiry").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.expiredCount", greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/reports/purchases").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/reports/transactions").header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void testCategoriesUsersSuppliersStockAdjustmentAndRxRejection() throws Exception {
        String adminToken = loginAndGetToken("admin", "admin123");
        String pharmaToken = loginAndGetToken("pharmacist", "pharma123");

        // Category CRUD
        MvcResult catRes = mockMvc.perform(post("/api/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Dermatology Test\",\"description\":\"Skin care\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long catId = objectMapper.readTree(catRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/categories/" + catId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Dermatology Updated\",\"description\":\"Topical creams\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Dermatology Updated"));

        mockMvc.perform(delete("/api/categories/" + catId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // Stock adjustment & negative validation
        mockMvc.perform(patch("/api/medicines/1/stock")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\":-5}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(patch("/api/medicines/1/stock")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quantity\":200}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.quantity").value(200));

        // Prescription rejection by pharmacist
        mockMvc.perform(post("/api/prescriptions/2/reject")
                        .header("Authorization", "Bearer " + pharmaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"remarks\":\"Missing clinic seal\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REJECTED"));

        // User CRUD
        MvcResult userRes = mockMvc.perform(post("/api/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Test Staff",
                                  "username": "teststaff1",
                                  "email": "teststaff1@medcorepms.com",
                                  "password": "password123",
                                  "phone": "+91-9000011111",
                                  "role": "PHARMACIST",
                                  "active": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long userId = objectMapper.readTree(userRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Test Staff Updated",
                                  "email": "teststaff1@medcorepms.com",
                                  "phone": "+91-9000011111",
                                  "role": "CUSTOMER",
                                  "active": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("CUSTOMER"));

        mockMvc.perform(delete("/api/users/" + userId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        // Supplier CRUD
        MvcResult supRes = mockMvc.perform(post("/api/suppliers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Test Pharma Agency",
                                  "contactPerson": "Ravi Kumar",
                                  "email": "ravi@testpharma.in",
                                  "phone": "+91-9888877777",
                                  "address": "Cuttack",
                                  "gstNumber": "21AABCT1234K1Z1",
                                  "active": true
                                }
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long supId = objectMapper.readTree(supRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/suppliers/" + supId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Test Pharma Agency Updated",
                                  "contactPerson": "Ravi Kumar",
                                  "email": "ravi@testpharma.in",
                                  "phone": "+91-9888877777",
                                  "address": "Bhubaneswar",
                                  "gstNumber": "21AABCT1234K1Z1",
                                  "active": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Test Pharma Agency Updated"));

        mockMvc.perform(delete("/api/suppliers/" + supId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }
}
