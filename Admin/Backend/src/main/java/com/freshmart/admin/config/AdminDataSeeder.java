package com.freshmart.admin.config;

import com.freshmart.admin.entity.AdminUser;
import com.freshmart.admin.entity.AuditLogEntity;
import com.freshmart.admin.entity.CounterPolicyEntity;
import com.freshmart.admin.entity.RoleBlueprintEntity;
import com.freshmart.admin.entity.UserLoginConfigEntity;
import com.freshmart.admin.entity.UserPermissionEntity;
import com.freshmart.admin.repository.AdminUserRepository;
import com.freshmart.admin.repository.AuditLogRepository;
import com.freshmart.admin.repository.CounterPolicyRepository;
import com.freshmart.admin.repository.RoleBlueprintRepository;
import com.freshmart.admin.service.AdminMapper;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminDataSeeder implements CommandLineRunner {

    private final RoleBlueprintRepository roleRepository;
    private final AdminUserRepository userRepository;
    private final CounterPolicyRepository counterRepository;
    private final AuditLogRepository auditLogRepository;
    private final AdminMapper mapper;

    public AdminDataSeeder(
        RoleBlueprintRepository roleRepository,
        AdminUserRepository userRepository,
        CounterPolicyRepository counterRepository,
        AuditLogRepository auditLogRepository,
        AdminMapper mapper
    ) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.counterRepository = counterRepository;
        this.auditLogRepository = auditLogRepository;
        this.mapper = mapper;
    }

    @Override
    @Transactional
    public void run(String... args) {
        seedIfEmpty();
    }

    @Transactional
    public void seedIfEmpty() {
        List<RoleBlueprintEntity> roles = seedRoles();
        seedCounters();
        seedUsers(roles);
        seedAuditLogs();
    }

    @Transactional
    public void resetAllToDefaults() {
        auditLogRepository.deleteAllInBatch();
        counterRepository.deleteAllInBatch();
        userRepository.deleteAll();
        roleRepository.deleteAllInBatch();
        seedIfEmpty();
    }

    private List<RoleBlueprintEntity> seedRoles() {
        if (roleRepository.count() > 0) {
            return roleRepository.findAllByOrderByIdAsc();
        }
        RoleBlueprintEntity cashier = buildCashierRole();
        RoleBlueprintEntity senior = buildSeniorBillerRole();
        RoleBlueprintEntity supervisor = buildSupervisorRole();
        RoleBlueprintEntity manager = buildManagerRole();
        return roleRepository.saveAll(List.of(cashier, senior, supervisor, manager));
    }

    private void seedCounters() {
        if (counterRepository.count() > 0) {
            return;
        }
        List<CounterPolicyEntity> counters = List.of(
            counter(1L, "Counter 1", "Main Checkout", "running", 347, 3, "Walk-In", "BL-1045", "USR-003", "2026-12-12 09:15 AM", true, 10, true),
            counter(2L, "Counter 2", "Main Checkout", "blank", 0, 0, "Walk-In", null, "USR-004", "2026-12-12 09:30 AM", true, 10, true),
            counter(3L, "Counter 3", "Main Checkout", "printed", 355, 2, "Walk-In", "BL-1043", "USR-002", "2026-12-12 08:45 AM", true, 15, false),
            counter(4L, "Counter 4", "Main Checkout", "blank", 0, 0, "Walk-In", null, null, null, true, 10, false),
            counter(5L, "Counter 5", "Main Checkout", "held", 341, 2, "Walk-In", "BL-1046", "USR-005", "2026-12-12 10:05 AM", true, 10, true),
            counter(6L, "Counter 6", "Main Checkout", "blank", 0, 0, "Walk-In", null, null, null, false, 15, false),
            counter(7L, "Counter 7", "Main Checkout", "paid", 650, 3, "Walk-In", "BL-1041", "USR-001", "2026-12-12 08:00 AM", false, 20, false),
            counter(8L, "Counter 8", "Main Checkout", "blank", 0, 0, "Walk-In", null, null, null, true, 10, false),
            counter(9L, "Counter 9", "Main Checkout", "blank", 0, 0, "Walk-In", null, null, null, true, 10, false),
            counter(10L, "Counter 10", "Main Checkout", "blank", 0, 0, "Walk-In", null, null, null, true, 10, false),
            counter(11L, "Express 1", "Express & Online", "running", 305, 2, "Pick Up", "BL-1044", "USR-003", "2026-12-12 09:40 AM", true, 5, true),
            counter(12L, "Express 2", "Express & Online", "blank", 0, 0, "Pick Up", null, null, null, true, 5, true)
        );
        counterRepository.saveAll(counters);
    }

    private void seedUsers(List<RoleBlueprintEntity> roles) {
        if (userRepository.count() > 0) {
            return;
        }
        RoleBlueprintEntity cashierRole = findRole(roles, "cashier");
        RoleBlueprintEntity seniorRole = findRole(roles, "senior_biller");
        RoleBlueprintEntity supervisorRole = findRole(roles, "supervisor");
        RoleBlueprintEntity managerRole = findRole(roles, "manager");

        AdminUser u1 = buildUser("USR-001", "Rajesh Kulkarni", "rajesh.mgr", "FM-101",
            "rajesh.k@freshmartpos.in", "+91 98110 44210", "manager", "active",
            "password_and_pin", "Fresh@2026", "9001", false, 0, "2026-11-18", true,
            List.of("ALL"), "2026-12-12 08:00 AM", 7L, "2025-04-12",
            "Store Manager for Faridpur Store (GR446544). Full override & Z-report authority.",
            managerRole);

        AdminUser u2 = buildUser("USR-002", "Priya Deshmukh", "priya.sup", "FM-108",
            "priya.d@freshmartpos.in", "+91 98731 82104", "supervisor", "active",
            "password_and_pin", "Priya#4580", "4580", false, 0, "2026-12-01", true,
            List.of("ALL"), "2026-12-12 08:45 AM", 3L, "2025-08-20",
            "Morning floor supervisor. Handles supervisor password overrides for reprints & post-print edits.",
            supervisorRole);

        AdminUser u3 = buildUser("USR-003", "Aarav Sharma", "aarav.pos", "FM-214",
            "aarav.s@freshmartpos.in", "+91 99104 33890", "senior_biller", "active",
            "password_and_pin", "Aarav@1122", "2211", false, 0, "2026-11-29", false,
            List.of("1", "2", "3", "11", "12"), "2026-12-12 09:15 AM", 1L, "2026-01-10",
            "Assigned to Main Counter 1-3 and Express Pick-Up lanes. Can edit unpaid printed bills with own password.",
            seniorRole);
        u3.getPermissions().getPaymentControl().setChangePaymentAfterPaid(true);
        u3.getPermissions().getPaymentControl().setChangePaymentAuthGate("supervisor_password");

        AdminUser u4 = buildUser("USR-004", "Neha Verma", "neha.cash", "FM-239",
            "neha.v@freshmartpos.in", "+91 97118 55201", "cashier", "active",
            "pin_only", "Neha@7788", "7788", false, 0, "2026-12-03", false,
            List.of("2", "4", "5"), "2026-12-12 09:30 AM", 2L, "2026-03-14",
            "Quick-PIN front cashier. Reprinting bills or changing payment options after print requires supervisor password.",
            cashierRole);

        AdminUser u5 = buildUser("USR-005", "Karan Mehta", "karan.del", "FM-244",
            "karan.m@freshmartpos.in", "+91 98991 64230", "custom", "active",
            "password_only", "Karan#3301", "3301", true, 1, "2026-10-15", false,
            List.of("5", "11", "12"), "2026-12-12 10:05 AM", 5L, "2026-06-02",
            "Delivery & Pick-up desk biller. Custom token-edit and post-print payment switch policy.",
            cashierRole);
        u5.getPermissions().getTokenControl().setEditTokenAfterPrint(true);
        u5.getPermissions().getTokenControl().setAuthGateForTokenEdit("user_password");
        u5.getPermissions().getPaymentControl().setChangePaymentAfterPrint(true);
        u5.getPermissions().getPaymentControl().setChangePaymentAuthGate("supervisor_password");
        u5.getPermissions().getPrintAndReprint().setReprintPasswordPolicy("user_password");
        u5.getPermissions().getPrintAndReprint().setReprintPromptRule("always");

        AdminUser u6 = buildUser("USR-006", "Simran Kaur", "simran.trn", "FM-302",
            "simran.k@freshmartpos.in", "+91 96504 19870", "cashier", "locked",
            "password_and_pin", "Simran@99", "9900", true, 5, "2026-11-05", false,
            List.of("6", "8"), "2026-12-10 06:40 PM", 6L, "2026-11-01",
            "Trainee account auto-locked after 5 failed Quick-PIN attempts on Counter 6.",
            cashierRole);
        u6.getPermissions().getClientAndStoreOps().setCanLoginToClient(false);
        u6.getPermissions().getBilling().setApplyDiscount(false);
        u6.getPermissions().getBilling().setMaxDiscountPercent(0);
        u6.getPermissions().getPrintAndReprint().setReprintBill(false);

        userRepository.saveAll(List.of(u1, u2, u3, u4, u5, u6));
    }

    private void seedAuditLogs() {
        if (auditLogRepository.count() > 0) {
            return;
        }
        LocalDateTime now = LocalDateTime.now();
        auditLogRepository.saveAll(List.of(
            audit("AUD-101", now.minusMinutes(5), "2026-12-12 10:12 AM", "Admin Console",
                "Neha Verma (neha.cash)", "USR-004", "permission_change",
                "Reprint Password Policy Enforced",
                "Set \"Password Requirement for Reprinting Bill\" to Supervisor Password on every duplicate copy."),
            audit("AUD-102", now.minusMinutes(15), "2026-12-12 09:45 AM", "Admin Console",
                "Karan Mehta (karan.del)", "USR-005", "permission_change",
                "Post-Print Payment Change Updated",
                "Enabled Change Payment After Bill Print with Supervisor Password gate (15 min window)."),
            audit("AUD-103", now.minusMinutes(45), "2026-12-12 09:15 AM", "Client POS (Counter 1)",
                "Aarav Sharma (aarav.pos)", "USR-003", "counter_session",
                "Client Login Verified",
                "Signed in using Password + Quick PIN on Counter 1 (Active bill BL-1045)."),
            audit("AUD-104", now.minusDays(2), "2026-12-10 06:42 PM", "Security Policy",
                "Simran Kaur (simran.trn)", "USR-006", "user_auth",
                "Account Auto-Locked",
                "Exceeded max Quick-PIN attempts (5/5) on Counter 6. Client login disabled until admin unlock.")
        ));
    }

    private RoleBlueprintEntity findRole(List<RoleBlueprintEntity> roles, String id) {
        return roles.stream().filter(r -> r.getId().equals(id)).findFirst().orElse(roles.getFirst());
    }

    private AdminUser buildUser(
        String id, String fullName, String username, String empCode, String email, String phone,
        String roleId, String status, String authMethod, String password, String pin,
        boolean forceReset, int failedAttempts, String pwdUpdatedAt, boolean canOverride,
        List<String> counters, String lastLoginAt, Long lastCounterId, String createdAt,
        String notes, RoleBlueprintEntity baseRole
    ) {
        AdminUser u = new AdminUser();
        u.setId(id);
        u.setFullName(fullName);
        u.setUsername(username);
        u.setEmployeeCode(empCode);
        u.setEmail(email);
        u.setPhone(phone);
        u.setRoleId(roleId);
        u.setStatus(status);
        u.setAllowedCounterTokens(new java.util.ArrayList<>(counters));
        u.setLastLoginAt(lastLoginAt);
        u.setLastLoginCounterId(lastCounterId);
        u.setCreatedAt(createdAt);
        u.setNotes(notes);

        UserLoginConfigEntity lc = new UserLoginConfigEntity();
        lc.setAuthMethod(authMethod);
        lc.setPasswordValue(password);
        lc.setQuickPin(pin);
        lc.setForcePasswordReset(forceReset);
        lc.setFailedAttempts(failedAttempts);
        lc.setPasswordUpdatedAt(pwdUpdatedAt);
        lc.setCanApproveSupervisorOverrides(canOverride);
        u.attachLoginConfig(lc);

        UserPermissionEntity perms = new UserPermissionEntity();
        mapper.copyRolePermissionsToUser(baseRole, perms);
        u.attachPermissions(perms);

        return u;
    }

    private CounterPolicyEntity counter(
        Long id, String name, String section, String status, int amount, int itemsCount,
        String mode, String activeBillNo, String activeUserId, String sessionStartedAt,
        boolean pinSwitch, int idleLockMins, boolean restrictAssigned
    ) {
        CounterPolicyEntity c = new CounterPolicyEntity();
        c.setId(id);
        c.setName(name);
        c.setSection(section);
        c.setStatus(status);
        c.setAmount(BigDecimal.valueOf(amount));
        c.setItemsCount(itemsCount);
        c.setMode(mode);
        c.setActiveBillNo(activeBillNo);
        c.setActiveUserId(activeUserId);
        c.setSessionStartedAt(sessionStartedAt);
        c.setRequirePinQuickSwitch(pinSwitch);
        c.setIdleLockMinutes(idleLockMins);
        c.setRestrictToAssignedUsers(restrictAssigned);
        return c;
    }

    private AuditLogEntity audit(
        String id, LocalDateTime createdAt, String ts, String actor, String targetName,
        String targetUserId, String category, String action, String details
    ) {
        AuditLogEntity a = new AuditLogEntity();
        a.setId(id);
        a.setCreatedAt(createdAt);
        a.setTimestamp(ts);
        a.setActor(actor);
        a.setTargetName(targetName);
        a.setTargetUserId(targetUserId);
        a.setCategory(category);
        a.setAction(action);
        a.setDetails(details);
        return a;
    }

    private RoleBlueprintEntity buildCashierRole() {
        RoleBlueprintEntity r = new RoleBlueprintEntity();
        r.setId("cashier");
        r.setName("Front Counter Cashier");
        r.setDescription("Standard checkout biller. Can create bills, issue tokens, and edit items before print; post-print edits, reprints, and payment switches require supervisor authorization or are locked.");
        r.setAccent("slate");
        r.getBilling().setMaxDiscountPercent(5);
        r.getPrintAndReprint().setMaxReprintsPerBill(2);
        return r;
    }

    private RoleBlueprintEntity buildSeniorBillerRole() {
        RoleBlueprintEntity r = new RoleBlueprintEntity();
        r.setId("senior_biller");
        r.setName("Senior Counter Biller");
        r.setDescription("Experienced checkout operator. Allowed limited post-print edits, token adjustments with password confirmation, and changing unpaid printed payment methods.");
        r.setAccent("blue");
        r.getBilling().setMaxDiscountPercent(12);
        r.getBillEditAfterPrint().setEditItemsAfterPrint(true);
        r.getBillEditAfterPrint().setEditDiscountOrNoteAfterPrint(true);
        r.getBillEditAfterPrint().setAuthGate("user_password");
        r.getBillEditAfterPrint().setEditWindowMinutes(30);
        r.getTokenControl().setEditTokenAfterPrint(true);
        r.getTokenControl().setVoidToken(true);
        r.getTokenControl().setAuthGateForTokenEdit("user_password");
        r.getPrintAndReprint().setReprintPasswordPolicy("user_password");
        r.getPrintAndReprint().setReprintPromptRule("after_first");
        r.getPrintAndReprint().setMaxReprintsPerBill(3);
        r.getPaymentControl().setAcceptCreditUdhaar(true);
        r.getPaymentControl().setChangePaymentAfterPrint(true);
        r.getPaymentControl().setChangePaymentAuthGate("user_password");
        r.getPaymentControl().setChangePaymentWindowMinutes(30);
        r.getPaymentControl().setMarkBillPaidWithoutSettlement(true);
        r.getClientAndStoreOps().setToggleItemAvailability(true);
        r.getClientAndStoreOps().setOpenCashDrawerAndCashFlow(true);
        r.getClientAndStoreOps().setViewSalesReports(true);
        return r;
    }

    private RoleBlueprintEntity buildSupervisorRole() {
        RoleBlueprintEntity r = new RoleBlueprintEntity();
        r.setId("supervisor");
        r.setName("Floor Shift Supervisor");
        r.setDescription("Shift lead with override PIN authority, post-print item & payment corrections, token voids, bill reprints, and petty cash management.");
        r.setAccent("amber");
        r.getBilling().setMaxDiscountPercent(25);
        r.getBilling().setOverLimitDiscountGate("user_password");
        r.getBilling().setPriceOverride(true);
        r.getBillEditAfterPrint().setEditItemsAfterPrint(true);
        r.getBillEditAfterPrint().setEditDiscountOrNoteAfterPrint(true);
        r.getBillEditAfterPrint().setEditCompletedPaidBill(true);
        r.getBillEditAfterPrint().setVoidPrintedBill(true);
        r.getBillEditAfterPrint().setAuthGate("user_password");
        r.getBillEditAfterPrint().setEditWindowMinutes(120);
        r.getTokenControl().setEditTokenAfterPrint(true);
        r.getTokenControl().setVoidToken(true);
        r.getTokenControl().setAuthGateForTokenEdit("none");
        r.getPrintAndReprint().setReprintPasswordPolicy("user_password");
        r.getPrintAndReprint().setReprintPromptRule("after_first");
        r.getPrintAndReprint().setMaxReprintsPerBill(5);
        r.getPaymentControl().setAcceptCreditUdhaar(true);
        r.getPaymentControl().setChangePaymentAfterPrint(true);
        r.getPaymentControl().setChangePaymentAfterPaid(true);
        r.getPaymentControl().setChangePaymentAuthGate("user_password");
        r.getPaymentControl().setChangePaymentWindowMinutes(120);
        r.getPaymentControl().setMarkBillPaidWithoutSettlement(true);
        r.getPaymentControl().setProcessRefund(true);
        r.getPaymentControl().setRefundAuthGate("user_password");
        r.getClientAndStoreOps().setAllowConcurrentSessions(true);
        r.getClientAndStoreOps().setToggleItemAvailability(true);
        r.getClientAndStoreOps().setAdjustInventoryStock(true);
        r.getClientAndStoreOps().setOpenCashDrawerAndCashFlow(true);
        r.getClientAndStoreOps().setViewSalesReports(true);
        r.getClientAndStoreOps().setExportReports(true);
        return r;
    }

    private RoleBlueprintEntity buildManagerRole() {
        RoleBlueprintEntity r = new RoleBlueprintEntity();
        r.setId("manager");
        r.setName("Store Manager");
        r.setDescription("Unrestricted FreshMart POS access across all counters, post-print bill & payment changes, refunds, inventory stock updates, and store open/close controls.");
        r.setAccent("emerald");
        r.getBilling().setMaxDiscountPercent(100);
        r.getBilling().setOverLimitDiscountGate("none");
        r.getBilling().setPriceOverride(true);
        r.getBillEditAfterPrint().setEditItemsAfterPrint(true);
        r.getBillEditAfterPrint().setEditDiscountOrNoteAfterPrint(true);
        r.getBillEditAfterPrint().setEditCompletedPaidBill(true);
        r.getBillEditAfterPrint().setVoidPrintedBill(true);
        r.getBillEditAfterPrint().setAuthGate("none");
        r.getBillEditAfterPrint().setEditWindowMinutes(-1);
        r.getBillEditAfterPrint().setRequireAuditReason(false);
        r.getTokenControl().setEditTokenAfterPrint(true);
        r.getTokenControl().setVoidToken(true);
        r.getTokenControl().setAuthGateForTokenEdit("none");
        r.getPrintAndReprint().setReprintPasswordPolicy("none");
        r.getPrintAndReprint().setReprintPromptRule("after_first");
        r.getPrintAndReprint().setMaxReprintsPerBill(-1);
        r.getPrintAndReprint().setForceDuplicateWatermark(false);
        r.getPaymentControl().setAcceptCreditUdhaar(true);
        r.getPaymentControl().setChangePaymentAfterPrint(true);
        r.getPaymentControl().setChangePaymentAfterPaid(true);
        r.getPaymentControl().setChangePaymentAuthGate("none");
        r.getPaymentControl().setChangePaymentWindowMinutes(-1);
        r.getPaymentControl().setMarkBillPaidWithoutSettlement(true);
        r.getPaymentControl().setProcessRefund(true);
        r.getPaymentControl().setRefundAuthGate("none");
        r.getClientAndStoreOps().setAllowConcurrentSessions(true);
        r.getClientAndStoreOps().setToggleItemAvailability(true);
        r.getClientAndStoreOps().setAdjustInventoryStock(true);
        r.getClientAndStoreOps().setOpenCashDrawerAndCashFlow(true);
        r.getClientAndStoreOps().setViewSalesReports(true);
        r.getClientAndStoreOps().setExportReports(true);
        r.getClientAndStoreOps().setToggleStoreOpenClose(true);
        return r;
    }
}
