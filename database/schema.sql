-- =============================================================================
-- Pharmacy Management System (PMS) - MySQL 8.0 Database Schema & Seed Data
-- =============================================================================

CREATE DATABASE IF NOT EXISTS pharmacy_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pharmacy_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS bill_items;
DROP TABLE IF EXISTS bills;
DROP TABLE IF EXISTS purchase_items;
DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS prescription_items;
DROP TABLE IF EXISTS prescriptions;
DROP TABLE IF EXISTS medicines;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- -----------------------------------------------------------------------------
-- 1. USERS
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    username VARCHAR(60) NOT NULL UNIQUE,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20),
    role VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_users_role CHECK (role IN ('ADMIN', 'PHARMACIST', 'CUSTOMER')),
    INDEX idx_users_role (role),
    INDEX idx_users_active (active)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 3. MEDICINES
-- -----------------------------------------------------------------------------
CREATE TABLE medicines (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    medicine_code VARCHAR(30) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    generic_name VARCHAR(150),
    manufacturer VARCHAR(120),
    category_id BIGINT NOT NULL,
    batch_number VARCHAR(60) NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    price DECIMAL(10, 2) NOT NULL,
    expiry_date DATE NOT NULL,
    reorder_level INT NOT NULL DEFAULT 15,
    prescription_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_medicines_category FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT uq_medicine_name_batch UNIQUE (name, batch_number),
    CONSTRAINT chk_medicine_quantity CHECK (quantity >= 0),
    CONSTRAINT chk_medicine_price CHECK (price >= 0),
    CONSTRAINT chk_medicine_reorder CHECK (reorder_level >= 0),
    INDEX idx_medicines_name (name),
    INDEX idx_medicines_category (category_id),
    INDEX idx_medicines_expiry (expiry_date),
    INDEX idx_medicines_quantity (quantity)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 4. PRESCRIPTIONS
-- -----------------------------------------------------------------------------
CREATE TABLE prescriptions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    prescription_code VARCHAR(40) NOT NULL UNIQUE,
    customer_id BIGINT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(20),
    doctor_name VARCHAR(120) NOT NULL,
    issue_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    remarks VARCHAR(500),
    verified_by BIGINT NULL,
    verified_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_prescriptions_status CHECK (status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    CONSTRAINT fk_prescriptions_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_prescriptions_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    INDEX idx_prescriptions_status (status),
    INDEX idx_prescriptions_customer_name (customer_name),
    INDEX idx_prescriptions_issue_date (issue_date)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 5. PRESCRIPTION ITEMS
-- -----------------------------------------------------------------------------
CREATE TABLE prescription_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    prescription_id BIGINT NOT NULL,
    medicine_id BIGINT NOT NULL,
    dosage VARCHAR(100),
    prescribed_quantity INT NOT NULL,
    instructions VARCHAR(255),
    CONSTRAINT fk_rx_items_prescription FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_rx_items_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_rx_quantity CHECK (prescribed_quantity > 0),
    INDEX idx_rx_items_rx (prescription_id)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 6. SUPPLIERS
-- -----------------------------------------------------------------------------
CREATE TABLE suppliers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(120),
    email VARCHAR(120) UNIQUE,
    phone VARCHAR(25) NOT NULL,
    address VARCHAR(255),
    gst_number VARCHAR(40),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_suppliers_name (name),
    INDEX idx_suppliers_active (active)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 7. PURCHASES
-- -----------------------------------------------------------------------------
CREATE TABLE purchases (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    purchase_number VARCHAR(40) NOT NULL UNIQUE,
    supplier_id BIGINT NOT NULL,
    invoice_number VARCHAR(60) NOT NULL UNIQUE,
    order_date DATE NOT NULL,
    received_date DATE NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ORDERED',
    total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    notes VARCHAR(255),
    created_by BIGINT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_purchases_status CHECK (status IN ('ORDERED', 'RECEIVED', 'CANCELLED')),
    CONSTRAINT fk_purchases_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_purchases_creator FOREIGN KEY (created_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT chk_purchase_total CHECK (total_amount >= 0),
    INDEX idx_purchases_status (status),
    INDEX idx_purchases_order_date (order_date)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 8. PURCHASE ITEMS
-- -----------------------------------------------------------------------------
CREATE TABLE purchase_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    purchase_id BIGINT NOT NULL,
    medicine_id BIGINT NOT NULL,
    quantity INT NOT NULL,
    unit_cost DECIMAL(10, 2) NOT NULL,
    line_total DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_purchase_items_purchase FOREIGN KEY (purchase_id) REFERENCES purchases(id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_purchase_items_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_purchase_item_qty CHECK (quantity > 0),
    CONSTRAINT chk_purchase_item_cost CHECK (unit_cost >= 0),
    CONSTRAINT chk_purchase_item_total CHECK (line_total >= 0),
    INDEX idx_purchase_items_purchase (purchase_id)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 9. BILLS
-- -----------------------------------------------------------------------------
CREATE TABLE bills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(40) NOT NULL UNIQUE,
    customer_id BIGINT NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(20),
    prescription_id BIGINT NULL,
    billed_by BIGINT NULL,
    subtotal DECIMAL(12, 2) NOT NULL,
    discount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    tax DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(12, 2) NOT NULL,
    payment_mode VARCHAR(20) NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID',
    billed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_bills_payment_mode CHECK (payment_mode IN ('CASH', 'UPI', 'CARD')),
    CONSTRAINT chk_bills_payment_status CHECK (payment_status IN ('PAID', 'PENDING')),
    CONSTRAINT fk_bills_customer FOREIGN KEY (customer_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_bills_prescription FOREIGN KEY (prescription_id) REFERENCES prescriptions(id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT fk_bills_biller FOREIGN KEY (billed_by) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT chk_bills_subtotal CHECK (subtotal >= 0),
    CONSTRAINT chk_bills_discount CHECK (discount >= 0),
    CONSTRAINT chk_bills_tax CHECK (tax >= 0),
    CONSTRAINT chk_bills_total CHECK (total_amount >= 0),
    INDEX idx_bills_billed_at (billed_at),
    INDEX idx_bills_payment_mode (payment_mode)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 10. BILL ITEMS
-- -----------------------------------------------------------------------------
CREATE TABLE bill_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bill_id BIGINT NOT NULL,
    medicine_id BIGINT NOT NULL,
    medicine_name VARCHAR(150) NOT NULL,
    batch_number VARCHAR(60) NOT NULL,
    quantity INT NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    line_total DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_bill_items_bill FOREIGN KEY (bill_id) REFERENCES bills(id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_bill_items_medicine FOREIGN KEY (medicine_id) REFERENCES medicines(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_bill_item_qty CHECK (quantity > 0),
    CONSTRAINT chk_bill_item_price CHECK (unit_price >= 0),
    CONSTRAINT chk_bill_item_total CHECK (line_total >= 0),
    INDEX idx_bill_items_bill (bill_id)
) ENGINE=InnoDB;

-- =============================================================================
-- REALISTIC SAMPLE DATA
-- Default passwords for sample users:
--   admin       -> admin123
--   pharmacist  -> pharma123
--   customer    -> customer123
-- (BCrypt hashes below are generated for those exact passwords; the Spring Boot
--  DataInitializer also ensures these sample accounts exist on startup.)
-- =============================================================================

INSERT INTO users (id, full_name, username, email, password_hash, phone, role, active) VALUES
(1, 'Dr. Bikram Barik', 'admin', 'admin@medcorepms.com', '$2a$10$kNNH/4ZosGuoj4Cf4qBt0uykzIVJhyRRb/WbvyrLACC9of41qnM5.', '+91-9876543210', 'ADMIN', TRUE),
(2, 'Priya Sharma (RPh)', 'pharmacist', 'pharmacist@medcorepms.com', '$2a$10$OfOQzxbiXU7XZdUkJtRYl.IlytI43.afjNo4hO5JH/avHyPUMthx.', '+91-9876543211', 'PHARMACIST', TRUE),
(3, 'Arjun Mehta', 'customer', 'arjun.mehta@example.com', '$2a$10$nlPGns0oYigrxpI9fcPjaOvzDhW6Ec6VEX4mZZIXAc0llLy8mpZFa', '+91-9811122233', 'CUSTOMER', TRUE),
(4, 'Sneha Nair (RPh)', 'sneha.pharma', 'sneha@medcorepms.com', '$2a$10$OfOQzxbiXU7XZdUkJtRYl.IlytI43.afjNo4hO5JH/avHyPUMthx.', '+91-9822233344', 'PHARMACIST', TRUE);

INSERT INTO categories (id, name, description) VALUES
(1, 'Analgesics & Antipyretics', 'Pain relievers and fever reducers'),
(2, 'Antibiotics', 'Prescription antibacterial medications'),
(3, 'Cardiovascular', 'Blood pressure, cholesterol, and heart care'),
(4, 'Antidiabetics', 'Blood glucose management therapies'),
(5, 'Gastrointestinal', 'Antacids, PPIs, and digestive health'),
(6, 'Respiratory & Allergy', 'Antihistamines, bronchodilators, and cough relief'),
(7, 'Vitamins & Supplements', 'Multivitamins, minerals, and immunity boosters');

INSERT INTO medicines (id, medicine_code, name, generic_name, manufacturer, category_id, batch_number, quantity, price, expiry_date, reorder_level, prescription_required) VALUES
(1, 'MED-1001', 'Dolo 650mg Tablet', 'Paracetamol', 'Micro Labs Ltd', 1, 'DL-2601A', 180, 32.50, DATE_ADD(CURDATE(), INTERVAL 420 DAY), 30, FALSE),
(2, 'MED-1002', 'Augmentin 625 Duo', 'Amoxicillin + Clavulanate', 'GSK Pharma', 2, 'AG-2604B', 65, 224.00, DATE_ADD(CURDATE(), INTERVAL 300 DAY), 20, TRUE),
(3, 'MED-1003', 'Azithral 500mg Tablet', 'Azithromycin', 'Alembic Pharma', 2, 'AZ-2602C', 12, 118.00, DATE_ADD(CURDATE(), INTERVAL 260 DAY), 25, TRUE),
(4, 'MED-1004', 'Telma 40mg Tablet', 'Telmisartan', 'Glenmark Pharma', 3, 'TM-2605A', 95, 196.00, DATE_ADD(CURDATE(), INTERVAL 390 DAY), 20, TRUE),
(5, 'MED-1005', 'Glycomet-GP 1 Tablet', 'Glimepiride + Metformin', 'USV Pvt Ltd', 4, 'GM-2603D', 14, 148.50, DATE_ADD(CURDATE(), INTERVAL 18 DAY), 20, TRUE),
(6, 'MED-1006', 'Pan-D Capsule', 'Pantoprazole + Domperidone', 'Alkem Labs', 5, 'PD-2607E', 140, 210.00, DATE_ADD(CURDATE(), INTERVAL 330 DAY), 25, FALSE),
(7, 'MED-1007', 'Montair LC Tablet', 'Montelukast + Levocetirizine', 'Cipla Ltd', 6, 'ML-2608F', 8, 215.00, DATE_ADD(CURDATE(), INTERVAL 24 DAY), 15, TRUE),
(8, 'MED-1008', 'Shelcal 500mg Tablet', 'Calcium + Vitamin D3', 'Torrent Pharma', 7, 'SC-2609G', 220, 144.00, DATE_ADD(CURDATE(), INTERVAL 500 DAY), 30, FALSE),
(9, 'MED-1009', 'Cetzine 10mg Tablet', 'Cetirizine', 'Dr. Reddy''s Labs', 6, 'CZ-2501X', 45, 22.00, DATE_SUB(CURDATE(), INTERVAL 18 DAY), 20, FALSE),
(10, 'MED-1010', 'Cefixime 200mg DT', 'Cefixime', 'Lupin Ltd', 2, 'CF-2502Y', 18, 108.00, DATE_SUB(CURDATE(), INTERVAL 42 DAY), 15, TRUE),
(11, 'MED-1011', 'Becosules Capsule', 'Vitamin B-Complex + C', 'Pfizer Ltd', 7, 'BC-2610H', 160, 54.00, DATE_ADD(CURDATE(), INTERVAL 460 DAY), 25, FALSE),
(12, 'MED-1012', 'Ecosprin 75mg Tablet', 'Aspirin', 'USV Pvt Ltd', 3, 'EC-2611J', 110, 8.50, DATE_ADD(CURDATE(), INTERVAL 310 DAY), 30, FALSE);

INSERT INTO prescriptions (id, prescription_code, customer_id, customer_name, customer_phone, doctor_name, issue_date, status, remarks, verified_by, verified_at) VALUES
(1, 'RX-2026-0001', 3, 'Arjun Mehta', '+91-9811122233', 'Dr. Rajesh Kulkarni (MD)', DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'VERIFIED', 'Verified dosage and signature against clinic stamp.', 2, DATE_SUB(NOW(), INTERVAL 1 DAY)),
(2, 'RX-2026-0002', NULL, 'Kavita Verma', '+91-9833344455', 'Dr. Ananya Sen (MBBS)', CURDATE(), 'PENDING', 'Awaiting pharmacist review for antibiotic course.', NULL, NULL),
(3, 'RX-2026-0003', NULL, 'Rohan Das', '+91-9844455566', 'Dr. S. Chakraborty', DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'REJECTED', 'Doctor registration number illegible; requested fresh Rx.', 2, DATE_SUB(NOW(), INTERVAL 4 DAY));

INSERT INTO prescription_items (prescription_id, medicine_id, dosage, prescribed_quantity, instructions) VALUES
(1, 2, '1 tab twice daily', 10, 'Take after meals for 5 days'),
(1, 4, '1 tab every morning', 30, 'Monitor BP weekly'),
(2, 3, '1 tab once daily', 5, 'Complete full 5-day course'),
(2, 7, '1 tab at bedtime', 10, 'Avoid driving if drowsy'),
(3, 5, '1 tab before breakfast', 15, 'Requires valid physician stamp');

INSERT INTO suppliers (id, name, contact_person, email, phone, address, gst_number, active) VALUES
(1, 'MedLine Wholesale Distributors', 'Suresh Agarwal', 'orders@medlinewholesale.in', '+91-9820011223', 'Plot 42, Pharma Industrial Estate, Pune', '27AABCM1234F1Z5', TRUE),
(2, 'Apollo Care Supply Chain', 'Meera Krishnan', 'supply@apollocaresc.com', '+91-9840022334', '18 Greams Road, Chennai', '33AAACA5678K1Z2', TRUE),
(3, 'LifeShield Pharma Agencies', 'Vikram Patel', 'dispatch@lifeshieldpharma.in', '+91-9898033445', 'SG Highway Medical Hub, Ahmedabad', '24AAACL9012M1Z8', TRUE);

INSERT INTO purchases (id, purchase_number, supplier_id, invoice_number, order_date, received_date, status, total_amount, notes, created_by) VALUES
(1, 'PO-2026-0001', 1, 'SUP-INV-8841', DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'RECEIVED', 18400.00, 'Monthly analgesic and GI replenishment', 1),
(2, 'PO-2026-0002', 2, 'SUP-INV-8910', DATE_SUB(CURDATE(), INTERVAL 3 DAY), NULL, 'ORDERED', 14250.20, 'Urgent antibiotic & respiratory restock', 1);

INSERT INTO purchase_items (purchase_id, medicine_id, quantity, unit_cost, line_total) VALUES
(1, 1, 200, 22.00, 4400.00),
(1, 6, 100, 140.00, 14000.00),
(2, 3, 50, 85.00, 4250.00),
(2, 7, 60, 166.67, 10000.20);

INSERT INTO bills (id, invoice_number, customer_id, customer_name, customer_phone, prescription_id, billed_by, subtotal, discount, tax, total_amount, payment_mode, payment_status, billed_at) VALUES
(1, 'INV-2026-0001', 3, 'Arjun Mehta', '+91-9811122233', 1, 2, 1121.00, 20.00, 55.05, 1156.05, 'UPI', 'PAID', NOW()),
(2, 'INV-2026-0002', NULL, 'Deepak Joshi', '+91-9765432100', NULL, 2, 480.50, 0.00, 24.03, 504.53, 'CASH', 'PAID', NOW()),
(3, 'INV-2026-0003', NULL, 'Neha Kapoor', '+91-9871122334', NULL, 1, 864.00, 0.00, 43.20, 907.20, 'CARD', 'PAID', DATE_SUB(NOW(), INTERVAL 6 DAY)),
(4, 'INV-2026-0004', 3, 'Arjun Mehta', '+91-9811122233', 1, 2, 1400.00, 50.00, 67.50, 1417.50, 'UPI', 'PAID', DATE_SUB(NOW(), INTERVAL 35 DAY)),
(5, 'INV-2026-0005', NULL, 'Sunita Rao', '+91-9880011223', NULL, 2, 901.00, 0.00, 45.05, 946.05, 'CARD', 'PAID', DATE_SUB(NOW(), INTERVAL 65 DAY)),
(6, 'INV-2026-0006', NULL, 'Manish Tiwari', '+91-9911223344', NULL, 1, 1680.00, 80.00, 80.00, 1680.00, 'CASH', 'PAID', DATE_SUB(NOW(), INTERVAL 95 DAY));

INSERT INTO bill_items (bill_id, medicine_id, medicine_name, batch_number, quantity, unit_price, line_total) VALUES
(1, 2, 'Augmentin 625 Duo', 'AG-2604B', 2, 224.00, 448.00),
(1, 4, 'Telma 40mg Tablet', 'TM-2605A', 3, 196.00, 588.00),
(1, 12, 'Ecosprin 75mg Tablet', 'EC-2611J', 10, 8.50, 85.00),
(2, 1, 'Dolo 650mg Tablet', 'DL-2601A', 5, 32.50, 162.50),
(2, 6, 'Pan-D Capsule', 'PD-2607E', 1, 210.00, 210.00),
(2, 11, 'Becosules Capsule', 'BC-2610H', 2, 54.00, 108.00),
(3, 8, 'Shelcal 500mg Tablet', 'SC-2609G', 6, 144.00, 864.00),
(4, 4, 'Telma 40mg Tablet', 'TM-2605A', 5, 196.00, 980.00),
(4, 6, 'Pan-D Capsule', 'PD-2607E', 2, 210.00, 420.00),
(5, 1, 'Dolo 650mg Tablet', 'DL-2601A', 10, 32.50, 325.00),
(5, 8, 'Shelcal 500mg Tablet', 'SC-2609G', 4, 144.00, 576.00),
(6, 6, 'Pan-D Capsule', 'PD-2607E', 8, 210.00, 1680.00);
