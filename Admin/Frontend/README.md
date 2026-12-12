# FreshMart POS — Admin Frontend (React + JS)

Admin console built with **React (JavaScript)**, **Vite**, and **Tailwind CSS** to manage users who can log into the FreshMart POS Client (`C:\Users\omkas\Desktop\BillingApplication\Client`) and configure granular billing & security permissions.

## Run Locally

```bash
npm install
npm run dev
```

Runs on `http://localhost:5174` (alongside Client Frontend on `:5173` and Client Backend on `:8081`). Vite proxies `/pos-api/*` to `http://localhost:8081/api/*` so **Client Counters** can optionally sync live counter statuses from the FreshMart POS Spring Boot backend.

## Implemented Modules

- **Client Users & Login Access**: Provision users, passwords, Quick Counter PINs, auth methods (`Password + Quick PIN`, `Password Only`, `Quick PIN Only`), force password reset, supervisor override authority, account suspend/unlock, and allowed billing counters (`Counter 1`–`Counter 10`, `Express 1`–`Express 2`).
- **Billing & Before/After Printed Bill Controls**: Separate pre-print (`Before Printed Bill`) and post-print (`After Printed Bill`) permissions, max discount % cap, password gate for over-limit discounts and post-print edits, edit time windows, audit reason enforcement, and voiding printed bills.
- **Token Edit & Reprint Password Policies**: Issue tokens, edit tokens before preparation or after token print, void/reprint tokens, and configure **Password Requirement for Reprinting Bill** (`No Password`, `User's Password`, `Supervisor Password Required`), prompt triggers, max reprints per bill, and `"DUPLICATE COPY"` watermark enforcement.
- **Payment Options & Post-Print Payment Changes**: Toggle allowed tenders (`Cash`, `Credit Card`, `UPI`, `Split / Part Payment`, `Wallet`, `Credit / Udhaar`, `Sodexo`), **Change Payment Options After Bill Print** (including paid bills in Reports), password gates, time windows, and refund approvals.
- **Permission Matrix, Role Templates, Policy Simulator & Audit JSON Export**: Inline cross-user matrix, one-click role template assignment, interactive Client POS action simulator with live password/PIN challenge verification, and downloadable policy JSON for backend integration.
