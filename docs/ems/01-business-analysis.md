# Expiry Management System (EMS)
## Phase 1 — Business Analysis

| Item | Value |
|---|---|
| Document | EMS-BA-01 |
| Phase | 1 of 14 — Business Analysis |
| Status | Draft for warehouse-management review |
| Scope | One warehouse: product expiry monitoring and inspection |
| Code produced in this phase | None |

**How to read this document.** Every requirement is tagged:

- **[C]** Confirmed: stated in the project brief and treated as fixed.
- **[A]** Assumption: a reasonable default the analyst proposes. It needs operational validation before it becomes a requirement. Each one has an ID (A-xx) and is cross-referenced to a question in Section 17.

---

## 1. Project Overview

EMS is an internal web application for a single retail-distribution warehouse. It helps warehouse personnel **identify, locate, inspect, monitor and document** product batches that are approaching or past their expiration date.

EMS is **not** a general inventory or WMS application. It keeps a reference copy of product, batch, quantity and location data because expiry monitoring depends on it. It does not run receiving, picking, shipping, purchasing or invoicing.

| Dimension | Scope |
|---|---|
| Sites | One warehouse, with Areas, Racks and Positions/Slots [C] |
| Unit of monitoring | Product **batch** (product + batch number + expiry date) [C] |
| Users | Super Admin, Warehouse Admin, Supervisor, Checker, Viewer [C] |
| Devices | Desktop/laptop, smartphone, USB scanner, Bluetooth scanner, phone camera [C] |
| Data entry | Manual, barcode scan, Excel import, all into one database [C] |
| Integrations | None. No ERP, WMS or production-system connection without explicit authorization [C] |
| Planned stack (Phase 2+) | Next.js, TypeScript, Tailwind, shadcn/ui, PostgreSQL, Prisma, Zod, Recharts [C] |

**Guiding principle [C]:** operational accuracy, data integrity and ease of use come before visual appearance.

---

## 2. Problem Statement

In a distribution warehouse, expiry risk is usually tracked by a mix of spreadsheets, paper checklists and memory. That causes predictable failures:

1. **Low visibility.** Nobody sees at once which batches will expire in the next 30 or 90 days, how many units are at risk, or where they are.
2. **Batches get merged.** When stock is recorded per product rather than per batch, two batches with different expiry dates look like one, and the earlier date is lost.
3. **Products are hard to find.** Records say a product is "in the warehouse" but not which area, rack and slot, so finding at-risk stock takes time.
4. **Inspections are not traceable.** It is hard to prove who checked what, when, and what they found, or which scheduled checks were missed.
5. **System and physical stock disagree unnoticed.** Quantity, expiry and location differences are found late, or "fixed" informally with no audit trail.
6. **Ad-hoc tasks get lost.** Supervisor requests ("check batch X in Area B today") go by voice or chat and are neither tracked nor verified.
7. **Reports are slow.** Building an expiry or inspection report by hand takes hours and is often out of date when finished.

**Business consequences:** expired goods shipped to stores, write-off losses, wasted labor searching for stock, failed audits, and slow reaction to near-expiry stock that could still be sold or returned.

---

## 3. Project Objectives

| # | Objective | Measurable target (proposed, [A]) |
|---|---|---|
| O1 | Monitor expiry per batch [C] | 100 % of active batches have an expiry date and a computed status |
| O2 | Flag products approaching expiry [C] | Status recomputed at least daily; a batch never shows a stale status |
| O3 | Locate products precisely [C] | 100 % of active batches assigned to a valid Position |
| O4 | Organize routine inspections [C] | Schedules configurable; missed inspections visible the next day |
| O5 | Let supervisors assign special tasks [C] | Each task has owner, deadline, priority and status |
| O6 | Identify products by barcode [C] | Known barcode resolves to its product in under 1 s |
| O7 | Record physical findings [C] | Each inspection stores checker, time, physical values and optional photos |
| O8 | Compare system and physical data [C] | Discrepancies flagged automatically, never auto-adjusted |
| O9 | Track completion and verification [C] | Every submitted inspection is verified or rejected by a supervisor |
| O10 | Produce operational reports [C] | 10 standard reports, exportable to Excel and PDF |

---

## 4. Confirmed Requirements

These come directly from the brief and are treated as fixed.

### 4.1 Configuration
- C-01: One warehouse only; no multi-warehouse management.
- C-02: Location hierarchy Warehouse → Area → Rack → Position/Slot.
- C-03: Routine inspections by checkers and supervisor-assigned inspections, in the same system.
- C-04: Devices: desktop/laptop, smartphone, USB scanner, Bluetooth scanner, camera scanning where supported.
- C-05: Input methods: manual, barcode, Excel import, all writing to the same database.

### 4.2 Data rules
- C-06: A product can have many batches; each batch has its own expiry date, quantities, location and status.
- C-07: Different batch expiry dates are never combined.
- C-08: A batch references its current storage position; location history stays traceable.
- C-09: Expiry status and inspection status are independent fields.
- C-10: A standard product barcode is **not** assumed to contain batch or expiry data.
- C-11: An inspection never changes official stock quantities. Only an authorized stock-adjustment transaction can.
- C-12: Invalid import rows are never saved automatically.
- C-13: Duplicate open tasks for the same batch and inspection purpose are prevented unless explicitly authorized.

### 4.3 Expiry thresholds (initial values, admin-configurable)
| Status | Rule (remaining days = expiry date − today) |
|---|---|
| SAFE | > 90 |
| WARNING | 31 – 90 |
| CRITICAL | 1 – 30 |
| EXPIRED | Expiry date has passed |

> Edge case to resolve: remaining days = **0** (expires today) is not covered by the brief. See A-03 and Q-04.

### 4.4 Inspection
- C-14: Routine schedules are configurable; no daily or weekly frequency is hardcoded.
- C-15: Assigned-task priorities: Normal, High, Critical, Urgent.
- C-16: Task statuses: Pending, Assigned, In Progress, Submitted, Verified, Rejected, Overdue.
- C-17: Inspection results: Match, Quantity discrepancy, Expiration discrepancy, Location discrepancy, Damaged product, Requires follow-up.
- C-18: Checkers can save drafts and submit.
- C-19: Supervisors can approve, reject, request reinspection, comment and record follow-up; every decision is audit-logged.

### 4.5 Platform
- C-20: Roles: Super Admin, Warehouse Admin, Supervisor, Checker, Viewer.
- C-21: In-app notification center; configurable thresholds; no repeated notification for an unchanged event.
- C-22: 10 reports, exportable to Excel and PDF, with date, product, area and inspection-status filters.
- C-23: Audit log with user, action, timestamp, previous value, new value and related product or batch.
- C-24: Safe deletion and historical data preservation.
- C-25: No connection to company production systems, ERP or internal databases without explicit authorization.

---

## 5. Assumptions Requiring Validation

Each assumption is a proposed default. None becomes a requirement until warehouse management confirms it (Section 17).

| ID | Assumption | Why it matters | Question |
|---|---|---|---|
| A-01 | Expiry dates are day-precise. Products printed with month/year only ("EXP 08/2027") are stored as the **last day** of that month. | Changes status calculation | Q-01 |
| A-02 | "Today" is computed in the warehouse's local time zone, and statuses are recomputed daily shortly after midnight plus on every change. | Status can flip at the wrong time otherwise | Q-02 |
| A-03 | Remaining days = 0 is treated as **CRITICAL** (still sellable today), and EXPIRED starts the day after. | Gap in the brief's thresholds | Q-04 |
| A-04 | One batch sits in **one** position at a time. If stock of a batch is split across positions, each portion is a separate batch-location record. | Drives the data model | Q-06 |
| A-05 | A position may hold several batches (mixed slot). | Drives location validation | Q-07 |
| A-06 | Batch number is unique **per product**, not globally. | Uniqueness constraint | Q-08 |
| A-07 | EMS quantity is a reference copy. Stock changes are recorded in EMS via manual entry, import or an authorized adjustment, because there is no ERP integration. | Defines who owns "system quantity" | Q-09, Q-10 |
| A-08 | A product has one primary barcode; additional barcodes (case/inner pack) can be registered as aliases. | Scanner lookup | Q-12 |
| A-09 | Quantities are counted in the product's **base unit** (e.g. pieces), with an optional pack conversion. | Discrepancy calculation | Q-13 |
| A-10 | Checkers have phones or shared devices with a camera and network access at their work location. | Photo evidence and offline needs | Q-15, Q-16 |
| A-11 | Network coverage inside the warehouse may have dead spots; the inspection form keeps drafts locally until it can sync. | Mobile reliability | Q-16 |
| A-12 | A routine inspection checks every active batch in its scope (area or rack), with no sampling. | Workload size | Q-19 |
| A-13 | A task is **Overdue** when its deadline passes before it is Submitted. A Submitted task is not overdue even if verification is late. | Status logic | Q-21 |
| A-14 | Every submitted inspection, routine or assigned, needs supervisor verification. | Supervisor workload | Q-22 |
| A-15 | A rejected inspection goes back to the same checker unless the supervisor reassigns it. | Workflow | Q-23 |
| A-16 | Only Warehouse Admin and Super Admin may post stock adjustments, and an adjustment must reference a reason, ideally a verified inspection. | Data integrity | Q-24 |
| A-17 | Expired batches stay visible until a recorded disposition (return, destroy, quarantine) sets their quantity to zero. EMS records the disposition but does not run the return or destruction process. | Avoids silently hiding expired stock | Q-25 |
| A-18 | The UI language is Indonesian with English available; dates use DD/MM/YYYY. | Usability | Q-28 |
| A-19 | Data is kept for at least 5 years, with no hard deletes of transactional records. | Retention and backups | Q-29 |
| A-20 | Photos are compressed on upload (for example to ≤ 1 MB each, at most 5 per inspection). | Storage sizing | Q-17 |
| A-21 | Expected scale: up to about 10,000 SKUs, 50,000 active batches, 50 concurrent users. | Performance targets | Q-30 |
| A-22 | Users sign in with username and password managed inside EMS; no company single sign-on at first. | Authentication design | Q-31 |

---

## 6. User Roles and Responsibilities

### 6.1 Responsibility summary

| Role | Main responsibility | Primary device |
|---|---|---|
| Super Admin | Users, roles, permissions, system settings, all master data, all reports | Desktop |
| Warehouse Admin | Products, batches, locations, imports/exports, expiry monitoring, stock adjustments [A-16] | Desktop |
| Supervisor | Monitors expiry, creates and assigns tasks, sets deadlines, verifies inspections, tracks performance | Desktop and phone |
| Checker | Runs routine and assigned inspections, scans, records findings and photos, submits | Phone and scanner |
| Viewer | Reads authorized dashboards, monitoring and reports; no editing | Desktop |

### 6.2 Permission matrix (proposed)

`F` full · `C` create · `R` read · `U` update · `A` approve · `—` none · `own` only records assigned to or created by the user

| Capability | Super Admin | Wh. Admin | Supervisor | Checker | Viewer |
|---|---|---|---|---|---|
| Users, roles, permissions | F | — | — | — | — |
| System settings and thresholds | F | R | R | — | — |
| Product master | F | CRU | R | R | R |
| Batches | F | CRU | R | R | R |
| Locations (area/rack/position) | F | CRU | R | R | R |
| Move batch between positions | F | CRU | R | — | — |
| Excel import | F | C | — | — | — |
| Export / reports | F | R | R | — | R (permitted) |
| Expiry monitoring | R | R | R | R | R |
| Inspection schedules | F | CRU | CRU | R | — |
| Assigned tasks | F | R | CRU | R own | — |
| Perform inspection | — | — | optional [Q-20] | CRU own | — |
| Verify inspection | F | — | A | — | — |
| Stock adjustment | F | C [A-16] | R | — | — |
| Register unknown barcode | F | C | request | request | — |
| Audit log | R | R (own scope) | R (inspections) | — | — |
| Notifications | own | own | own | own | own |

**Segregation of duties [A]:** a supervisor cannot verify an inspection they performed themselves.

---

## 7. Single-Warehouse Operational Workflow

The end-to-end life of a batch inside EMS:

```mermaid
flowchart LR
    A[Goods received<br/>in warehouse] --> B[Batch registered in EMS<br/>manual / scan / Excel]
    B --> C[Batch assigned<br/>to a Position]
    C --> D[Expiry engine computes<br/>remaining days and status]
    D --> E{Status}
    E -->|SAFE| F[Routine inspection<br/>per schedule]
    E -->|WARNING / CRITICAL| G[Notification and<br/>attention list]
    G --> H[Supervisor assigns<br/>extra inspection]
    E -->|EXPIRED| I[Expired alert]
    F --> J[Checker inspects<br/>and submits]
    H --> J
    J --> K[Supervisor verifies]
    K -->|Discrepancy confirmed| L[Authorized stock adjustment<br/>or location correction]
    K -->|Match| D
    L --> D
    I --> M[Disposition recorded<br/>return / destroy / quarantine]
    M --> N[Batch closed<br/>history kept]
```

Daily operating rhythm (proposed [A]):

| When | Who | Activity |
|---|---|---|
| Daily, after midnight | System | Recompute statuses, mark overdue tasks, generate notifications |
| Start of shift | Supervisor | Review dashboard and attention list, assign extra tasks |
| Start of shift | Checker | Open task list: routine due today plus assigned tasks |
| During shift | Checker | Inspect, scan, record, photograph, submit |
| During or end of shift | Supervisor | Verify submissions, decide follow-up |
| As needed | Warehouse Admin | Register batches, import, move locations, post approved adjustments |
| Weekly / monthly | Supervisor, management | Reports and performance review |

---

## 8. Location Hierarchy

```mermaid
flowchart TD
    W[Warehouse<br/>Main Warehouse] --> A1[Area<br/>AREA-A]
    W --> A2[Area<br/>AREA-B]
    A1 --> R1[Rack<br/>RACK-A01]
    A1 --> R2[Rack<br/>RACK-A02]
    R1 --> P1[Position<br/>A01-01]
    R1 --> P2[Position<br/>A01-02]
    R1 --> P3[Position<br/>A01-03]
    P3 --> B1[Batch LOT-2405<br/>EXP 2027-03-31]
    P3 --> B2[Batch LOT-2411<br/>EXP 2027-09-30]
```

### 8.1 Rules

| Rule | Type |
|---|---|
| Exactly one warehouse record exists; it cannot be deleted. | [C] |
| Codes are unique within their parent; the full code `AREA / RACK / POSITION` is unique in the warehouse. | [C] |
| Batches can be assigned only to a **Position**, never directly to an Area or Rack. | [C] "prevent invalid assignments" |
| A position must be **active** to receive stock. | [A] |
| An area, rack or position holding stock cannot be deactivated or deleted. | [C] safe deletion |
| Codes are never reused after deactivation, so history stays unambiguous. | [A] |
| Every move writes a location-history record: from, to, quantity, user, time, reason. | [C] |
| Optional attributes: location type (ambient, chilled, quarantine, damaged), capacity. | [A] Q-07 |

### 8.2 Search directions
- **Product → locations:** for a product, list every batch and the full path to its position.
- **Location → products:** for an area, rack or position, list every batch stored there with expiry status.

---

## 9. Routine Inspection Workflow

### 9.1 Concepts
- **Inspection schedule**: a rule with a scope (area, rack, or expiry status such as "all CRITICAL batches"), a recurrence (configurable interval), assigned checkers, and an active period.
- **Inspection round**: one occurrence of a schedule, generated automatically for a due date, containing the list of batches to check.
- **Missed inspection**: a round item not submitted by the end of its due window.

### 9.2 Activity diagram

```mermaid
flowchart TD
    S([Start]) --> A[Admin or Supervisor defines schedule<br/>scope, recurrence, checkers]
    A --> B[System generates round on due date<br/>list of batches in scope]
    B --> C[Checker opens Routine Inspection list]
    C --> D[Checker goes to location<br/>sorted by Area > Rack > Position]
    D --> E[Scan or select batch]
    E --> F[Fill inspection form<br/>physical expiry, qty, condition, photo]
    F --> G{Complete?}
    G -->|No| H[Save draft] --> D
    G -->|Yes| I[Submit]
    I --> J{More items<br/>in round?}
    J -->|Yes| D
    J -->|No| K[Round marked complete]
    B --> L{Due window<br/>passed with<br/>open items?}
    L -->|Yes| M[Items marked Missed<br/>notify supervisor]
    K --> N[Supervisor verification<br/>Section 10 flow]
    M --> N2[Supervisor reschedules<br/>or assigns task]
    N --> E2([End])
    N2 --> E2
```

### 9.3 Business rules
- Recurrence is configurable (every N days, specific weekdays, monthly) [C]. Proposed default frequency by expiry status, e.g. CRITICAL weekly, WARNING bi-weekly, SAFE monthly, is [A] and needs Q-18.
- Items in a round are ordered by walking path (Area → Rack → Position) to cut travel time [A].
- A batch that moves or reaches zero quantity before inspection drops out of the open round, with a note [A].
- History of every round, including missed items, is kept permanently [C].

---

## 10. Supervisor-Assigned Inspection Workflow

### 10.1 Task status model

```mermaid
stateDiagram-v2
    [*] --> Pending: Task created, no checker
    [*] --> Assigned: Task created with checker
    Pending --> Assigned: Checker assigned
    Assigned --> InProgress: Checker starts / saves draft
    InProgress --> Submitted: Checker submits
    Submitted --> Verified: Supervisor approves
    Submitted --> Rejected: Supervisor rejects
    Rejected --> Assigned: Reinspection requested
    Pending --> Overdue: Deadline passed
    Assigned --> Overdue: Deadline passed
    InProgress --> Overdue: Deadline passed
    Overdue --> InProgress: Checker resumes
    Overdue --> Submitted: Late submission
    Verified --> [*]
```

> Open decisions: whether Rejected is final or always loops back (A-15, Q-23), and whether Overdue is a status or a flag shown alongside the real status (Q-21). Analyst recommendation: keep **Overdue as a separate flag** so the task does not lose its working status.

### 10.2 Activity diagram

```mermaid
flowchart TD
    S([Start]) --> A[Supervisor reviews dashboard<br/>or attention list]
    A --> B[Create task: batch, location,<br/>purpose, priority, deadline, description]
    B --> C{Open task exists for<br/>same batch + purpose?}
    C -->|Yes| D{Supervisor authorizes<br/>duplicate?}
    D -->|No| E[Open the existing task instead]
    D -->|Yes, with reason| F[Task created]
    C -->|No| F
    F --> G[Assign checker]
    G --> H[Checker notified]
    H --> I[Checker starts task<br/>In Progress]
    I --> J[Go to location, scan, inspect]
    J --> K[Submit inspection<br/>Submitted]
    K --> L[Supervisor verifies]
    L -->|Approve| M[Verified<br/>follow-up recorded]
    L -->|Reject / reinspect| G
    F --> N{Deadline passed<br/>before submit?}
    N -->|Yes| O[Overdue flag<br/>notify supervisor]
    M --> Z([End])
```

### 10.3 Verification activity

```mermaid
flowchart TD
    A[Submitted inspection] --> B[Supervisor opens verification screen]
    B --> C[Compare system vs physical<br/>expiry, qty, location, condition, photos]
    C --> D{Decision}
    D -->|Approve| E[Verified]
    D -->|Reject| F[Rejected with mandatory comment]
    D -->|Request reinspection| G[New or reopened task]
    E --> H{Discrepancy found?}
    H -->|No| I[Done]
    H -->|Yes| J[Record follow-up action]
    J --> K[Warehouse Admin posts<br/>stock adjustment / location fix / expiry correction]
    K --> L[Audit log entry]
    F --> L
    G --> L
    E --> L
```

---

## 11. Barcode Scanning Workflow

### 11.1 Device behaviour
- **USB and Bluetooth scanners** are expected to work in keyboard-emulation (HID) mode: they "type" the code and send Enter. The scan field must keep focus and treat fast input ending in Enter as a scan [C].
- **Camera scanning** runs in the phone browser where supported (needs HTTPS and camera permission). It is a fallback for checkers without a hardware scanner [C].
- Supported symbologies [A, Q-12]: EAN-13, EAN-8, UPC-A, Code 128, plus QR if the warehouse uses QR location labels.

### 11.2 Activity diagram

```mermaid
flowchart TD
    S([Scan]) --> A[Read value<br/>USB / Bluetooth / camera / typed]
    A --> B[Normalize: trim, remove control chars]
    B --> C{Barcode found?}
    C -->|One product| D[Show product]
    C -->|No| U[Unknown barcode]
    D --> E[List registered batches<br/>with expiry, qty, location]
    E --> F{How many batches?}
    F -->|0| G[Warn: product has no active batch<br/>offer batch registration request]
    F -->|1| H[Pre-select, user confirms]
    F -->|Many| I[User selects batch<br/>sorted by expiry ascending]
    H --> J[Show expiry date, status,<br/>full location]
    I --> J
    J --> K[Continue: inspection form,<br/>move, or view detail]
    U --> V{User role}
    V -->|Admin| W[Controlled registration:<br/>new product or link as alias]
    V -->|Checker / Supervisor| X[Submit registration request<br/>with photo; admin approves]
    W --> Y[Audit log]
    X --> Y
```

### 11.3 Rules
- A scan never selects a batch automatically when more than one exists. The user always confirms the batch [C].
- Unknown barcodes never create products silently. Registration is controlled and audited [C].
- Optional [A, Q-14]: if the warehouse prints its own **location labels**, scanning a position barcode first and then a product barcode would confirm location automatically.
- Clear feedback: audible beep and color banner for found, not found and wrong location [A].

---

## 12. Functional Requirements

Priority: **M** must · **S** should · **C** could (MoSCoW).

### 12.1 Authentication and access
| ID | Requirement | Pri |
|---|---|---|
| FR-AUTH-01 | Users sign in with secure credentials; sessions expire after inactivity. | M |
| FR-AUTH-02 | Role-based access control enforced on the server for every action, not only hidden in the UI. | M |
| FR-AUTH-03 | Super Admin creates, deactivates and resets users; users are deactivated, never deleted. | M |
| FR-AUTH-04 | Permissions configurable per role. | S |

### 12.2 Location management
| ID | Requirement | Pri |
|---|---|---|
| FR-LOC-01 | Create, edit, deactivate areas, racks and positions. | M |
| FR-LOC-02 | Enforce the hierarchy and code uniqueness (Section 8.1). | M |
| FR-LOC-03 | Assign batches to positions only; reject invalid or inactive targets. | M |
| FR-LOC-04 | Move a batch (full or partial quantity) with reason; write location history. | M |
| FR-LOC-05 | Search products by location and locations by product. | M |
| FR-LOC-06 | Print location labels with barcode or QR. | C |

### 12.3 Product master
| ID | Requirement | Pri |
|---|---|---|
| FR-PRD-01 | Maintain product ID, SKU, barcode, name, brand, category, unit, description, supplier, active flag. | M |
| FR-PRD-02 | SKU unique; primary barcode unique among active products. | M |
| FR-PRD-03 | Search and filter; detail view with batches and inspection history. | M |
| FR-PRD-04 | Maintain categories and suppliers as master lists. | M |
| FR-PRD-05 | Additional barcodes per product (aliases). | S |

### 12.4 Batch management
| ID | Requirement | Pri |
|---|---|---|
| FR-BAT-01 | Maintain batch number, product, expiry date, production date (optional), received date, initial qty, current qty, position, supplier, status. | M |
| FR-BAT-02 | Validate: expiry required; production ≤ received; production < expiry; quantities ≥ 0. | M |
| FR-BAT-03 | Never merge batches with different expiry dates. | M |
| FR-BAT-04 | Current quantity changes only through recorded stock movements (receipt, move, adjustment, disposition). | M |
| FR-BAT-05 | Expiry-date correction needs a reason and is audit-logged. | M |
| FR-BAT-06 | Record disposition of expired or damaged batches. | S |

### 12.5 Data input
| ID | Requirement | Pri |
|---|---|---|
| FR-IN-01 | Manual entry forms with validation. | M |
| FR-IN-02 | Keyboard-wedge scanner input on any scan field. | M |
| FR-IN-03 | Camera scanning on supported phones. | S |
| FR-IN-04 | Downloadable Excel templates for products and batches. | M |
| FR-IN-05 | Import preview with column, type, date and reference validation and duplicate detection, row by row. | M |
| FR-IN-06 | Error report downloadable; nothing saved until the user confirms; invalid rows never saved. | M |
| FR-IN-07 | Import history: file, user, time, row counts, outcome. | M |

### 12.6 Expiry monitoring
| ID | Requirement | Pri |
|---|---|---|
| FR-EXP-01 | Compute remaining days and status per batch from configurable thresholds. | M |
| FR-EXP-02 | Recompute daily and after any change to expiry date or thresholds. | M |
| FR-EXP-03 | Monitoring table: Product, SKU, Batch, Qty, Expiry, Remaining days, Area, Rack, Position, Status; search, sort, filter, paginate, export. | M |
| FR-EXP-04 | Expiry status stored or derived separately from inspection status. | M |
| FR-EXP-05 | Only batches with quantity > 0 count toward risk totals by default. | S [A] |

### 12.7 Inspection
| ID | Requirement | Pri |
|---|---|---|
| FR-INS-01 | Configurable routine schedules by area, rack or status. | M |
| FR-INS-02 | Automatic round generation; due, completed and missed tracking. | M |
| FR-INS-03 | Supervisor creates tasks with all fields from the brief. | M |
| FR-INS-04 | Duplicate open-task prevention with authorized override and reason. | M |
| FR-INS-05 | Mobile inspection form with all fields from the brief, draft and submit. | M |
| FR-INS-06 | Automatic discrepancy detection (qty, expiry, location) pre-fills the result; checker can add Damaged / Follow-up. | M |
| FR-INS-07 | Photo capture and upload. | M |
| FR-INS-08 | Inspection never updates stock directly. | M |
| FR-INS-09 | Multiple results per inspection allowed (e.g. qty discrepancy and damaged). | S [A] |

### 12.8 Verification
| ID | Requirement | Pri |
|---|---|---|
| FR-VER-01 | Side-by-side system vs physical comparison with photos. | M |
| FR-VER-02 | Approve, reject (comment required), request reinspection, add follow-up. | M |
| FR-VER-03 | Every decision audit-logged. | M |
| FR-VER-04 | Approved discrepancy can launch a prefilled stock-adjustment request for Warehouse Admin. | S |

### 12.9 Dashboard, notifications, reports
| ID | Requirement | Pri |
|---|---|---|
| FR-DSH-01 | KPI cards and charts listed in the brief, with filters. | M |
| FR-DSH-02 | "Requires immediate attention" list: expired with qty > 0, critical uninspected, overdue tasks, failed inspections. | M |
| FR-NTF-01 | In-app notifications for the events in the brief, by role. | M |
| FR-NTF-02 | De-duplication: one notification per event per status change. | M |
| FR-NTF-03 | Configurable thresholds and per-user read and unread state. | M |
| FR-NTF-04 | Email or push channels. | C [Q-27] |
| FR-RPT-01 | The 10 reports in the brief, with date, product, area and status filters. | M |
| FR-RPT-02 | Export to Excel and PDF. | M |

### 12.10 Audit and settings
| ID | Requirement | Pri |
|---|---|---|
| FR-AUD-01 | Log user, action, timestamp, old value, new value, related entity for all create, update, deactivate, import, verification and adjustment actions. | M |
| FR-AUD-02 | Audit log is append-only and not editable by any role. | M |
| FR-SET-01 | Settings for thresholds, notification rules, session timeout, photo limits. | M |

---

## 13. Non-Functional Requirements

| ID | Category | Requirement (targets are [A] until confirmed) |
|---|---|---|
| NFR-01 | Data integrity | Foreign keys, unique constraints and server-side validation on every write; transactions for multi-step changes such as move or adjust. |
| NFR-02 | Traceability | No hard delete of transactional records; soft delete or deactivate only. |
| NFR-03 | Performance | Barcode lookup < 1 s; monitoring table page < 2 s at 50,000 batches; dashboard < 3 s. |
| NFR-04 | Scalability | Supports the scale in A-21 without redesign. |
| NFR-05 | Availability | Available during operating shifts; planned maintenance outside shifts. |
| NFR-06 | Mobile usability | Works on a 360 px wide screen; touch targets ≥ 44 px; one-hand scan button; readable in poor lighting. |
| NFR-07 | Scanner compatibility | Works with HID keyboard-wedge scanners without drivers. |
| NFR-08 | Connectivity tolerance | Inspection drafts survive a lost connection and page reload. Full offline mode is out of scope unless Q-16 requires it. |
| NFR-09 | Security | Hashed passwords, HTTPS only, secure cookies, CSRF protection, rate-limited login, least-privilege roles. |
| NFR-10 | Session security | Idle timeout (e.g. 30 min desktop, configurable); logout on all devices by admin. |
| NFR-11 | Backup and recovery | Automated daily database backup, at least 30 days kept, restore tested; photo storage backed up. |
| NFR-12 | Time correctness | All timestamps stored in UTC, displayed and computed in the warehouse time zone. |
| NFR-13 | Accessibility | Status colors always paired with a text label or icon, never color alone; contrast meets WCAG AA. |
| NFR-14 | Browser support | Current Chrome, Edge, Firefox; Chrome on Android and Safari on iOS. |
| NFR-15 | Maintainability | Modular code, typed end to end, automated tests for the expiry engine and permissions. |
| NFR-16 | Localization | Indonesian and English labels [A-18]. |
| NFR-17 | Isolation | No outbound connection to ERP or company systems [C-25]. |

---

## 14. Use Case Diagram

Mermaid has no native UML use-case notation, so actors are shown on the left and use cases grouped by subsystem.

```mermaid
flowchart LR
    SA((Super Admin))
    WA((Warehouse Admin))
    SV((Supervisor))
    CK((Checker))
    VW((Viewer))
    SYS((System<br/>scheduler))

    subgraph EMS[Expiry Management System]
        direction TB
        subgraph ADM[Administration]
            UC1([Manage users and roles])
            UC2([Configure settings and thresholds])
            UC3([View audit log])
        end
        subgraph MD[Master data]
            UC4([Manage products])
            UC5([Manage batches])
            UC6([Manage locations])
            UC7([Move batch location])
            UC8([Import from Excel])
            UC9([Register unknown barcode])
            UC10([Post stock adjustment])
        end
        subgraph MON[Monitoring]
            UC11([View dashboard])
            UC12([Monitor expiry])
            UC13([View notifications])
            UC14([Generate and export reports])
        end
        subgraph INS[Inspection]
            UC15([Define routine schedule])
            UC16([Create and assign task])
            UC17([Scan barcode])
            UC18([Perform inspection])
            UC19([Upload photo evidence])
            UC20([Verify inspection])
            UC21([Recompute status / flag overdue])
        end
    end

    SA --- UC1 & UC2 & UC3 & UC14
    WA --- UC4 & UC5 & UC6 & UC7 & UC8 & UC9 & UC10 & UC12
    SV --- UC11 & UC12 & UC15 & UC16 & UC20 & UC14
    CK --- UC17 & UC18 & UC19 & UC13
    VW --- UC11 & UC12 & UC14
    SYS --- UC21

    UC18 -. includes .-> UC17
    UC18 -. extends .-> UC19
    UC17 -. extends .-> UC9
```

Super Admin inherits every Warehouse Admin and Supervisor use case; the lines above show only the extra ones.

### 14.1 Key use case summaries

| UC | Name | Actor | Precondition | Main success outcome |
|---|---|---|---|---|
| UC5 | Manage batches | Wh. Admin | Product exists, position active | Batch saved with expiry, qty, position; status computed |
| UC8 | Import from Excel | Wh. Admin | Template filled | Valid rows saved after preview and confirmation; errors reported; history logged |
| UC16 | Create and assign task | Supervisor | Batch exists | Task with priority and deadline assigned; checker notified; no unauthorized duplicate |
| UC18 | Perform inspection | Checker | Task or routine item open | Inspection submitted with physical values; discrepancy flagged; stock untouched |
| UC20 | Verify inspection | Supervisor | Inspection Submitted | Approved / rejected / reinspection; follow-up recorded; audit logged |
| UC21 | Recompute status | System | Daily schedule | Every batch status current; overdue tasks flagged; notifications de-duplicated |

---

## 15. Activity Diagrams

Diagrams already given: operational flow (§7), routine inspection (§9.2), assigned inspection (§10.2), verification (§10.3), barcode scan (§11.2). The remaining key flows:

### 15.1 Excel import

```mermaid
flowchart TD
    S([Start]) --> A[Download template]
    A --> B[Fill and upload file]
    B --> C{File type and<br/>headers valid?}
    C -->|No| X[Reject file with message] --> Z([End])
    C -->|Yes| D[Validate each row:<br/>required fields, types, dates,<br/>product / position references]
    D --> E[Detect duplicates:<br/>in file and against database]
    E --> F[Preview: valid / warning / error rows]
    F --> G{User decision}
    G -->|Cancel| H[Nothing saved<br/>history: cancelled] --> Z
    G -->|Download errors| I[Error report file] --> F
    G -->|Confirm valid rows| J[Save valid rows in one transaction]
    J --> K{Transaction ok?}
    K -->|No| L[Roll back all<br/>history: failed] --> Z
    K -->|Yes| M[Write stock movements,<br/>audit log, import history]
    M --> N[Recompute expiry status]
    N --> Z
```

Whether a file with some invalid rows may be partly imported or must be fixed and re-uploaded whole is open (Q-11). Invalid rows are never saved either way [C-12].

### 15.2 Expiry status engine

```mermaid
flowchart TD
    T([Daily trigger or batch / threshold change]) --> A[Load active batches with qty > 0]
    A --> B[remaining = expiry_date − today<br/>warehouse time zone]
    B --> C{remaining}
    C -->|< 0| E[EXPIRED]
    C -->|0 … critical_max| CR[CRITICAL]
    C -->|critical_max+1 … warning_max| W[WARNING]
    C -->|> warning_max| SF[SAFE]
    E & CR & W & SF --> D{Status changed<br/>since last run?}
    D -->|No| N[No notification]
    D -->|Yes| F[Save new status,<br/>status-change history]
    F --> G[Create one notification<br/>per role rule]
    G --> H{Critical or expired<br/>and not inspected<br/>within N days?}
    H -->|Yes| I[Uninspected-critical alert]
    H -->|No| J([Done])
    I --> J
    N --> J
```

### 15.3 Stock adjustment after a verified discrepancy

```mermaid
flowchart TD
    A[Verified inspection<br/>with qty discrepancy] --> B[Adjustment request prefilled:<br/>batch, system qty, physical qty, reason]
    B --> C[Warehouse Admin reviews]
    C --> D{Approve?}
    D -->|No| E[Close request with reason]
    D -->|Yes| F[Post stock movement<br/>type ADJUSTMENT]
    F --> G[Batch current qty updated]
    G --> H[Audit log: old qty, new qty,<br/>inspection reference]
    H --> I[Recompute status]
```

### 15.4 Batch location move

```mermaid
flowchart TD
    A[Select batch] --> B[Scan or choose target position]
    B --> C{Target active and<br/>valid position?}
    C -->|No| D[Block with reason]
    C -->|Yes| E{Full or partial qty?}
    E -->|Full| F[Update batch position]
    E -->|Partial| G[Split into batch-location record<br/>same batch number and expiry]
    F --> H[Write location history and audit]
    G --> H
```

---

## 16. Identified Operational Risks

| # | Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|---|
| R-01 | Initial data is incomplete or wrong (missing expiry dates, unknown positions) | High | High | Data-cleansing step before go-live; import validation; "unlocated" report; go-live per area |
| R-02 | EMS quantity drifts from the real system of record because there is no ERP integration | High | High | Clear ownership of quantity (Q-09); periodic reconciliation import; discrepancy report |
| R-03 | Checkers record inspections without being at the location | Medium | High | Require a scan of product (and location label, if adopted) before the form opens; photo evidence; server-side timestamp |
| R-04 | Wrong batch picked after scanning a product with many batches | Medium | High | Mandatory batch confirmation; show expiry and position large; warn when the batch is not registered at the scanned location |
| R-05 | Month/year-only or unreadable expiry dates on packaging | High | Medium | Agreed date rule (A-01); "unreadable" option; photo of the label |
| R-06 | Poor Wi-Fi or mobile signal inside racks | Medium | Medium | Local draft persistence; light pages; compressed photos; retry upload |
| R-07 | Scanner sends extra characters or uses the wrong keyboard layout | Medium | Low | Input normalization; setup guide; per-model scanner test in Phase 13 |
| R-08 | Alert fatigue from too many notifications | High | Medium | De-duplication, role targeting, digest view, configurable thresholds |
| R-09 | Inspection workload exceeds checker capacity | Medium | Medium | Configurable scope and frequency; workload view per checker; priority ordering |
| R-10 | Supervisor verification backlog | Medium | Medium | Bulk approve for clean "Match" results (if allowed, Q-22); ageing alert on Submitted items |
| R-11 | Unauthorized stock changes or over-wide permissions | Low | High | Server-side RBAC; adjustment only by authorized roles; append-only audit log |
| R-12 | Data loss (server failure, accidental deletion) | Low | High | Soft delete; daily backups with tested restore |
| R-13 | Low user adoption; return to paper | Medium | High | Fast mobile flow, training, pilot in one area, feedback loop |
| R-14 | Status shown in the wrong time zone, flipping a day early or late | Low | Medium | Single configured time zone; automated tests on date boundaries |
| R-15 | Duplicate products from uncontrolled barcode registration | Medium | Medium | Approval-based registration; alias linking; duplicate check by SKU and name |
| R-16 | Photos expose personal or sensitive information | Low | Low | Guidance on what to photograph; access limited to authorized roles |

---

## 17. Questions Requiring Confirmation from Warehouse Management

Grouped by topic. The linked assumption is used until an answer is received.

### Expiry and dates
- **Q-01** (A-01) Do some products show only month/year expiry? If so, use the first or last day of the month?
- **Q-02** (A-02) What is the warehouse time zone (WIB, WITA, WIT), and at what time should the daily status update run?
- **Q-03** Are the 90 / 30 day thresholds the same for every category, or do some categories (e.g. fresh, dairy, pharma) need their own thresholds?
- **Q-04** (A-03) A batch expiring **today**: CRITICAL or EXPIRED?
- **Q-05** Is there a store-acceptance rule, such as minimum remaining shelf life at dispatch, that should appear as its own alert?

### Locations and batches
- **Q-06** (A-04) Can one batch be split across several positions? How often?
- **Q-07** (A-05) Can one position hold several batches or several products? Are there special zones (chilled, quarantine, damaged, returns)?
- **Q-08** (A-06) Is a batch number unique per product, or can two suppliers use the same number for the same product?
- **Q-09** (A-07) Which system is the official source of stock quantity today? Should EMS import it periodically, or is EMS quantity maintained only inside EMS?
- **Q-10** Who performs and approves stock receiving, and should EMS register batches at receiving or later?
- **Q-11** Excel import: may valid rows be imported while invalid rows are rejected, or must the whole file be fixed first?

### Barcodes and devices
- **Q-12** (A-08) Which barcode types appear on products and cartons? Do cases and pieces use different barcodes?
- **Q-13** (A-09) In which unit are physical counts done: piece, inner pack or carton?
- **Q-14** Does the warehouse have, or want, printed barcode or QR labels on racks and positions?
- **Q-15** (A-10) Which scanner models are in use? Do checkers use personal phones or company devices?
- **Q-16** (A-11) Is network coverage reliable across all areas? Is full offline inspection required?
- **Q-17** (A-20) Are photos mandatory for every inspection, only for discrepancies, or optional? Any limit on count or size?

### Inspection policy
- **Q-18** What routine frequency is used today per area or per expiry status?
- **Q-19** (A-12) Does a routine inspection check every batch in scope, or a sample?
- **Q-20** Do supervisors also perform inspections themselves?
- **Q-21** (A-13) When exactly is a task "overdue": past the deadline without submission, or without verification?
- **Q-22** (A-14) Must every inspection be verified, or can clean "Match" results be auto-accepted or bulk-approved?
- **Q-23** (A-15) After rejection, does the task return to the same checker by default?
- **Q-24** (A-16) Who may approve stock adjustments, and is a second approval needed above a quantity or value limit?
- **Q-25** (A-17) What happens to expired stock (return to supplier, destruction, quarantine), and should EMS record that disposition?
- **Q-26** Which product conditions should be selectable (e.g. good, dented, leaking, torn label, pest, wet)?

### Platform and governance
- **Q-27** Are in-app notifications enough, or are email or WhatsApp alerts needed later?
- **Q-28** (A-18) Preferred UI language and date format?
- **Q-29** (A-19) How long must inspection records, photos and audit logs be kept?
- **Q-30** (A-21) Approximate number of SKUs, active batches and users?
- **Q-31** (A-22) Is company single sign-on required, and is there a password policy to follow?
- **Q-32** Where will EMS be hosted (on-premise server or cloud), and who owns backups?
- **Q-33** Which reports does management need most urgently, and in what layout?
- **Q-34** Should the pilot go live in one area first?

---

## Phase 1 Exit Criteria

Phase 1 is complete when:

1. Warehouse management has reviewed Sections 4 and 5.
2. Questions Q-01 to Q-34 are answered, or explicitly deferred with the related assumption accepted.
3. Accepted assumptions are moved into the confirmed list.

**Next phase (on approval): Phase 2, System Architecture.** It covers application layers, module boundaries, the authentication and RBAC approach, background jobs (status engine, overdue checks, notifications), file storage for photos, the scanner input strategy, and deployment topology. Still no application code.
