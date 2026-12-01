# MedCore PMS — Pharmacy Management System

A full-stack **Pharmacy Management System (PMS)** built as a B.Tech Software Engineering Mini Project using **React.js (Vite + Tailwind CSS + Recharts + Lucide Icons + Axios)**, **Java Spring Boot (Spring Web + Spring Data JPA + Hibernate + Spring Security JWT)**, and **MySQL 8.0**.

---

## Architecture & Project Structure

```
Pharmacy-Management-System/
├── backend/                     # Spring Boot REST API (Controller -> Service -> Repository)
│   ├── .mvn/wrapper/            # Maven Wrapper (no global Maven install required)
│   ├── src/main/java/com/pharmacy/pms/
│   │   ├── config/              # SecurityConfig, JwtService, JwtAuthenticationFilter, DataInitializer
│   │   ├── controller/          # REST Controllers for all 9 modules
│   │   ├── dto/                 # Request & Response DTO records with Jakarta Validation
│   │   ├── entity/              # 10 normalized JPA entities + domain enums
│   │   ├── exception/           # GlobalExceptionHandler & custom HTTP exceptions
│   │   ├── repository/          # Spring Data JPA repositories & JPQL queries
│   │   └── service/             # Transactional business logic & validations
│   ├── src/main/resources/application.yml
│   ├── src/test/java/           # End-to-end MockMvc integration test suite
│   ├── .env.example
│   └── pom.xml
├── frontend/                    # React + Vite + Tailwind CSS SaaS Dashboard
│   ├── src/
│   │   ├── api/                 # Axios client with JWT interceptor
│   │   ├── components/          # Layout sidebar, Modal, Printable Tax InvoiceModal
│   │   ├── context/             # AuthContext, ToastContext
│   │   ├── pages/               # Dashboard, POS, Medicines, Prescriptions, Invoices, Suppliers, Purchases, Reports, Users, Login
│   │   └── utils/               # Currency & date formatting helpers
│   ├── .env.example
│   └── package.json
├── database/
│   └── schema.sql               # Normalized MySQL 8.0 schema (10 tables) + realistic seed data
├── screenshots/                 # Project demonstration screenshots
├── .gitignore
└── README.md
```

---

## Implemented Modules

| Module | Key Capabilities |
| :--- | :--- |
| **A. Dashboard** | Live MySQL KPIs (total medicines, categories, sales, today's revenue, low-stock, expired, near-expiry, pending Rx), 6-month sales area chart, category inventory bar chart, alerts widget, recent transactions |
| **B. User Management** | Admin-only user CRUD, search, role filter, role assignment (`ADMIN`, `PHARMACIST`, `CUSTOMER`), active status toggle |
| **C. Medicine Inventory** | Medicine & Category CRUD, search by name/code/ID/batch, category filter, stock adjustment, availability badge, validation against negative quantity/price and duplicate name+batch |
| **D. Stock & Expiry Alerts** | Automatic detection of low-stock (`quantity <= reorderLevel`), expired (`expiryDate < today`), and near-expiry (`<= 30 days`) medicines |
| **E. Prescription Management** | Multi-medicine Rx submission, search by Rx code/ID/customer/doctor, **Pharmacist-only** verification/rejection, blocks dispensing Rx-required medicines without a `VERIFIED` prescription |
| **F. Sales & Billing (POS)** | Live catalog search, cart controls, availability & expiry checks, Rx verification enforcement, discount & GST calculation, simulated Cash/UPI/Card payment, automatic stock deduction, **printable tax invoice** |
| **G. Supplier Management** | Supplier CRUD, search, GSTIN & contact management |
| **H. Purchase Management** | Purchase order creation, supplier invoice recording, **Receive Stock** workflow that automatically adds received quantities to inventory |
| **I. Reports & Analytics** | Daily sales, monthly sales (with daily chart), inventory valuation, low-stock, expiry, purchase history, and transaction history reports |

---

## Sample Login Accounts

All sample accounts are automatically seeded on startup (if the `users` table is empty) and can also be launched with **1-click demo buttons** on the Login page:

| Role | Username | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin` | `admin123` | Full access to Dashboard, POS, Inventory, Suppliers, Purchases, Reports, and User Management |
| **PHARMACIST** | `pharmacist` | `pharma123` | Verify/Reject Prescriptions, POS Billing, Inventory, Suppliers, Purchases, Reports |
| **CUSTOMER** | `customer` | `customer123` | Browse Medicine Catalog, Submit & Track Prescriptions, View Own Invoices |

> **Note on Role-Based Authorization:** Per clinical safety rules, **only `PHARMACIST` accounts** can verify or reject prescriptions (`/api/prescriptions/{id}/verify` and `/reject`). `ADMIN` and `CUSTOMER` accounts receive `403 Forbidden` if attempting to verify a prescription.

---

## Prerequisites & Windows 11 Configuration

1. **Java JDK 21+** (tested on JDK 26.0.1; compiles with `--release 21`).
2. **Node.js 20+ & npm** (tested on Node v22.21.0, npm 10.9.4).
3. **MySQL Server 8.0** (installed as Windows service `MySQL80`).

### Step 1: Start & Configure MySQL 8.0 on Windows 11

1. Open **PowerShell as Administrator** (or Services `services.msc`) and start MySQL:
   ```powershell
   net start MySQL80
   ```
2. Open **MySQL Workbench** or **MySQL Command Line Client** and run the database initialization script [database/schema.sql](database/schema.sql):
   ```powershell
   & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < database\schema.sql
   ```
   *(Alternatively, if you only create an empty `pharmacy_db` database—or let Spring Boot create it automatically via `createDatabaseIfNotExist=true`—the backend's `DataInitializer` will automatically create tables via Hibernate and populate sample data on first startup.)*

---

## Running the Application (Windows 11)

### Terminal 1 — Start Spring Boot Backend (`http://localhost:8080`)

Set your MySQL credentials via environment variables in PowerShell, then start the backend using the included Maven Wrapper (`mvnw.cmd`):

```powershell
cd backend
$env:DB_HOST="localhost"
$env:DB_PORT="3306"
$env:DB_NAME="pharmacy_db"
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_root_password"
.\mvnw.cmd spring-boot:run
```

Wait until you see: `Started PmsBackendApplication`.
Verify the API health endpoint in your browser or PowerShell:
```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

### Terminal 2 — Start React Frontend (`http://localhost:5173`)

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in Chrome/Edge.

---

## Running Automated Backend Tests

The backend includes a full Spring Boot MockMvc integration test suite covering medicine CRUD & search, low-stock/expiry detection, prescription submission & pharmacist-only verification, unauthorized prescription sale blocking, insufficient-stock & expired-medicine blocking, POS billing & stock deduction, purchase order receipt, dashboard metrics, user RBAC, and all 7 reports:

```powershell
cd backend
.\mvnw.cmd test
```

---

## Publishing to GitHub

```powershell
git init
git add .
git commit -m "Build complete Pharmacy Management System (React + Spring Boot + MySQL)"
git branch -M main
git remote add origin https://github.com/<your-username>/Pharmacy-Management-System.git
git push -u origin main
```
