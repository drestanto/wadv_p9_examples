# Auth API — JWT + RBAC Demo
## Web Advanced Development — P9

---

## Setup

```bash
npm install
# Edit .env → isi DATABASE_URL
# Buat database: CREATE DATABASE auth_api_db;
npx prisma migrate dev --name init
node prisma/seed.js    # buat 2 user awal
npm run dev
```

---

## Struktur Project

```
auth-api/
├── prisma/
│   ├── schema.prisma       ← model User dengan field role
│   └── seed.js             ← buat admin + user awal
├── src/
│   ├── middleware/
│   │   └── auth.js         ← authenticate + authorize middleware
│   └── index.js            ← semua endpoint
├── .env
└── package.json
```

---

## Endpoints & Test Sequence di Postman

### 1. Register user baru
```
POST /auth/register
Body: { "name": "Citra", "email": "citra@mail.com", "password": "citra123" }
→ 201: user baru dengan role "user"
```

### 2. Login sebagai user biasa
```
POST /auth/login
Body: { "email": "budi@mail.com", "password": "user123" }
→ 200: { token: "eyJ...", user: { role: "user" } }
```

### 3. Akses /profile dengan token
```
GET /profile
Header: Authorization: Bearer <token dari step 2>
→ 200: data profil
```

### 4. Akses /users sebagai user biasa → ditolak
```
GET /users
Header: Authorization: Bearer <token dari step 2>
→ 403: Akses ditolak — hanya admin
```

### 5. Login sebagai admin
```
POST /auth/login
Body: { "email": "admin@mail.com", "password": "admin123" }
→ 200: { token: "eyJ...", user: { role: "admin" } }
```

### 6. Akses /users sebagai admin → berhasil
```
GET /users
Header: Authorization: Bearer <token dari step 5>
→ 200: list semua user
```

### 7. Test tanpa token → 401
```
GET /profile
(tidak ada header Authorization)
→ 401: Token tidak ada — login dulu
```

### 8. Test token expired / salah → 401
```
GET /profile
Header: Authorization: Bearer token-palsu-salah
→ 401: Token tidak valid atau sudah expired
```

---

## Cara Kerja JWT (Ringkasan)

```
[Login]
Client → POST /auth/login → Server
         ← { token: "header.payload.signature" }

[Akses Protected Route]
Client → GET /profile
         Header: Authorization: Bearer <token>
         → middleware verify token → inject req.user
         → handler jalan → response

[Token Structure]
eyJhbGciOiJIUzI1NiJ9   ← header  (base64: { alg: "HS256" })
.eyJ1c2VySWQiOjF9       ← payload (base64: { userId, email, role, exp })
.SflKxwRJSMeKKF2QT4fw   ← signature (HMAC-SHA256 dengan JWT_SECRET)
```

---

## User Awal (dari seed)

| Email | Password | Role |
|-------|----------|------|
| admin@mail.com | admin123 | admin |
| budi@mail.com | user123 | user |
