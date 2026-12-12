# FreshMart POS — Admin Backend (Java 21 + Spring Boot + Hibernate)

Manages FreshMart POS Client login accounts, granular billing/print/token/reprint/payment permissions, counter session policies, role templates, and security audit logs using **Spring Boot**, **Hibernate / JPA**, and **PostgreSQL**.

## Configuration

Defaults in `src/main/resources/application.yml`:
- Server port: `8082`
- PostgreSQL DB: `jdbc:postgresql://localhost:5432/freshmart_admin` (`DB_URL`, `DB_USERNAME`, `DB_PASSWORD`)
- Client POS Backend link: `http://localhost:8081` (`CLIENT_BACKEND_URL`)

## Run with PostgreSQL

```powershell
.\mvnw.cmd spring-boot:run
```

## Run Standalone (In-Memory H2 Profile)

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=h2"
```

## Key Endpoints

- **Admin Console (`/api/admin/...`)**: `GET /bootstrap`, `GET/POST/PUT/DELETE /users`, `PATCH /users/{id}/status`, `GET /roles`, `POST /roles/apply`, `GET/PUT /counters`, `POST /counters/sync-client`, `GET/POST /audit-logs`, `POST /simulator/evaluate`, `POST /reset-defaults`
- **Client Integration (`/api/client-auth/...`, `/api/client-policy/...`)**: `POST /client-auth/login`, `POST /client-auth/logout`, `GET /client-auth/users/{username}/permissions`, `POST /client-policy/authorize`
