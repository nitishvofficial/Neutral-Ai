# API Contract (v1)

Base URL: `/api/v1`

## Authentication
All endpoints except `GET /api/v1/health` require `Authorization: Bearer <supabase_jwt>` header.
Roles (`employee`, `finance`, `management`, `admin`) are enforced server-side from the verified user profile.

---

## Endpoints

### 1. Health Check
- **GET `/api/v1/health`**
- **Response `200 OK`**:
  ```json
  { "status": "ok", "service": "neutral-ai-backend", "version": "1.0.0" }
  ```

### 2. Current User Profile
- **GET `/api/v1/me`**
- **Response `200 OK`**:
  ```json
  { "id": "uuid", "email": "user@company.com", "role": "employee", "full_name": "Jane Doe" }
  ```
- **Errors**: `401 Unauthorized`

### 3. Create Procurement Request
- **POST `/api/v1/requests`**
- **Request Body**:
  ```json
  {
    "item_name": "Business Laptop",
    "material_code": "MAT-LAPTOP-001",
    "quantity": 100,
    "justification": "Q1 engineering onboarding",
    "cost_center": "CC-ENG-01"
  }
  ```
- **Validation**: `quantity > 0`
- **Response `201 Created`**:
  ```json
  {
    "id": "uuid",
    "requester_id": "uuid",
    "item_name": "Business Laptop",
    "material_code": "MAT-LAPTOP-001",
    "requested_quantity": 100,
    "available_inventory": 20,
    "shortage_quantity": 80,
    "status": "PENDING_APPROVAL",
    "created_at": "2026-12-30T10:00:00Z"
  }
  ```
- **Errors**: `422 Unprocessable Entity`, `401 Unauthorized`

### 4. List Procurement Requests
- **GET `/api/v1/requests`**
- **Response `200 OK`**: Array of request objects.

### 5. Get Procurement Request
- **GET `/api/v1/requests/{id}`**
- **Response `200 OK`**: Request object with approvals & ERP status.
- **Errors**: `404 Not Found`

### 6. Check Mock ERP Inventory
- **POST `/api/v1/inventory/check`**
- **Request Body**: `{ "material_code": "MAT-LAPTOP-001", "requested_quantity": 100 }`
- **Response `200 OK`**:
  ```json
  {
    "material_code": "MAT-LAPTOP-001",
    "available_quantity": 20,
    "requested_quantity": 100,
    "shortage_quantity": 80,
    "warehouse": "WH-CENTRAL-01"
  }
  ```

### 7. Query Procurement Policy (AI/RAG Boundary)
- **POST `/api/v1/knowledge/query`**
- **Request Body**: `{ "query": "What is the approval policy for 80 laptops?" }`
- **Response `200 OK`**:
  ```json
  {
    "answer": "Purchases over $10,000 require both Finance and Management approval.",
    "citations": ["policy-doc-v1.pdf#page=4"],
    "source": "ai-rag-service"
  }
  ```

### 8. Compare Supplier Quotes (AI/RAG Boundary)
- **POST `/api/v1/quotes/compare`**
- **Request Body**: `{ "request_id": "uuid", "material_code": "MAT-LAPTOP-001", "quantity": 80 }`
- **Response `200 OK`**:
  ```json
  {
    "request_id": "uuid",
    "recommended_supplier": "Dell Enterprise",
    "quotes": [
      { "supplier": "Dell Enterprise", "unit_price": 1150.0, "lead_time_days": 5, "score": 0.94 },
      { "supplier": "Lenovo Direct", "unit_price": 1180.0, "lead_time_days": 7, "score": 0.89 }
    ]
  }
  ```

### 9. Finance Approval
- **POST `/api/v1/approvals/finance`**
- **Role Required**: `finance` or `admin`
- **Request Body**: `{ "request_id": "uuid", "decision": "APPROVED", "comments": "Budget verified" }`
- **Response `200 OK`**: Updated approval & request status.
- **Errors**: `403 Forbidden`, `404 Not Found`

### 10. Management Approval
- **POST `/api/v1/approvals/management`**
- **Role Required**: `management` or `admin`
- **Request Body**: `{ "request_id": "uuid", "decision": "APPROVED", "comments": "Approved for Q1" }`
- **Response `200 OK`**: Updated approval & request status.
- **Errors**: `403 Forbidden`, `404 Not Found`

### 11. Create Simulated SAP Purchase Requisition
- **POST `/api/v1/erp/purchase-requisition`**
- **Headers**: `Idempotency-Key: <unique-key>` (optional; defaults to `request_id` if omitted)
- **Request Body**: `{ "request_id": "uuid", "supplier_id": "SUP-DELL-01", "simulate_failure": false }`
- **Precondition**: Both `finance` and `management` approvals must be `APPROVED`.
- **Response `201 Created`** (or `200 OK` if idempotent replay):
  ```json
  {
    "transaction_id": "SAP-PR-100001",
    "request_id": "uuid",
    "status": "CREATED",
    "shortage_quantity": 80,
    "idempotent_replay": false
  }
  ```
- **Errors**: `400 Bad Request` (missing approvals), `502 Bad Gateway` (simulated ERP failure)

### 12. Verify ERP Transaction
- **GET `/api/v1/erp/transactions/{id}`**
- **Response `200 OK`**: `{ "transaction_id": "SAP-PR-100001", "status": "VERIFIED", "erp_system": "MOCK_SAP" }`
- **Errors**: `404 Not Found`

### 13. Audit Events
- **GET `/api/v1/audit/events`**
- **Response `200 OK`**: Array of immutable audit event records.
