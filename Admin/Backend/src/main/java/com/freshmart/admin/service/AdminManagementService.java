package com.freshmart.admin.service;

import com.freshmart.admin.dto.BulkApplyRoleRequest;
import com.freshmart.admin.dto.CounterPolicyDto;
import com.freshmart.admin.dto.LoginConfigDto;
import com.freshmart.admin.dto.PermissionsDto;
import com.freshmart.admin.dto.RoleBlueprintDto;
import com.freshmart.admin.dto.SaveUserRequest;
import com.freshmart.admin.dto.UpdateCounterPolicyRequest;
import com.freshmart.admin.dto.UserDto;
import com.freshmart.admin.entity.AdminUser;
import com.freshmart.admin.entity.CounterPolicyEntity;
import com.freshmart.admin.entity.RoleBlueprintEntity;
import com.freshmart.admin.entity.UserLoginConfigEntity;
import com.freshmart.admin.entity.UserPermissionEntity;
import com.freshmart.admin.exception.BusinessRuleException;
import com.freshmart.admin.exception.ResourceNotFoundException;
import com.freshmart.admin.repository.AdminUserRepository;
import com.freshmart.admin.repository.CounterPolicyRepository;
import com.freshmart.admin.repository.RoleBlueprintRepository;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AdminManagementService {

    private static final DateTimeFormatter TIME_ONLY =
        DateTimeFormatter.ofPattern("hh:mm a", Locale.ENGLISH);

    private final AdminUserRepository userRepository;
    private final RoleBlueprintRepository roleRepository;
    private final CounterPolicyRepository counterRepository;
    private final ClientBackendBridgeService clientBridge;
    private final AuditService auditService;
    private final AdminMapper mapper;

    public AdminManagementService(
        AdminUserRepository userRepository,
        RoleBlueprintRepository roleRepository,
        CounterPolicyRepository counterRepository,
        ClientBackendBridgeService clientBridge,
        AuditService auditService,
        AdminMapper mapper
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.counterRepository = counterRepository;
        this.clientBridge = clientBridge;
        this.auditService = auditService;
        this.mapper = mapper;
    }

    public List<UserDto> listUsers() {
        return userRepository.findAllByOrderByIdAsc().stream()
            .map(mapper::toUserDto)
            .toList();
    }

    public UserDto getUser(String id) {
        AdminUser user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        return mapper.toUserDto(user);
    }

    @Transactional
    public UserDto createUser(SaveUserRequest req) {
        String username = req.username().trim().toLowerCase(Locale.ENGLISH);
        if (userRepository.existsByUsernameIgnoreCase(username)) {
            throw new BusinessRuleException("Username already exists: " + username);
        }

        String id = (req.id() != null && !req.id().isBlank() && !userRepository.existsById(req.id().trim()))
            ? req.id().trim()
            : generateUserId();

        AdminUser user = new AdminUser();
        user.setId(id);
        user.setFullName(req.fullName().trim());
        user.setUsername(username);
        user.setEmployeeCode(
            req.employeeCode() != null && !req.employeeCode().isBlank()
                ? req.employeeCode().trim()
                : "FM-" + ThreadLocalRandom.current().nextInt(310, 999)
        );
        user.setEmail(
            req.email() != null && !req.email().isBlank()
                ? req.email().trim()
                : username + "@freshmartpos.in"
        );
        user.setPhone(req.phone() != null ? req.phone().trim() : "");
        user.setStatus(normalizeStatus(req.status()));
        user.setCreatedAt(LocalDate.now().toString());
        user.setNotes(req.notes() != null ? req.notes().trim() : "Created from FreshMart Admin Console.");
        user.setAllowedCounterTokens(toCounterTokens(req.allowedCounterIds()));

        UserLoginConfigEntity lc = new UserLoginConfigEntity();
        applyLoginConfig(lc, req.loginConfig(), req.roleId());
        user.attachLoginConfig(lc);

        UserPermissionEntity perms = new UserPermissionEntity();
        String baseRoleId = (req.roleId() == null || "custom".equalsIgnoreCase(req.roleId()))
            ? "cashier"
            : req.roleId().trim();
        roleRepository.findById(baseRoleId).ifPresent(role -> mapper.copyRolePermissionsToUser(role, perms));
        if (req.permissions() != null) {
            mapper.applyPermissionsDto(perms, req.permissions());
        }
        user.attachPermissions(perms);
        user.setRoleId(detectMatchingRole(perms));

        AdminUser saved = userRepository.save(user);
        auditService.record(
            "Admin Console",
            saved.getFullName() + " (" + saved.getUsername() + ")",
            saved.getId(),
            "user_auth",
            "Created Client POS User",
            "Provisioned " + saved.getRoleId() + " profile."
        );
        return mapper.toUserDto(saved);
    }

    @Transactional
    public UserDto updateUser(String id, SaveUserRequest req) {
        AdminUser user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));

        String username = req.username().trim().toLowerCase(Locale.ENGLISH);
        if (userRepository.existsByUsernameIgnoreCaseAndIdNot(username, id)) {
            throw new BusinessRuleException("Username already exists: " + username);
        }

        user.setFullName(req.fullName().trim());
        user.setUsername(username);
        if (req.employeeCode() != null && !req.employeeCode().isBlank()) {
            user.setEmployeeCode(req.employeeCode().trim());
        }
        user.setEmail(req.email() != null ? req.email().trim() : user.getEmail());
        user.setPhone(req.phone() != null ? req.phone().trim() : user.getPhone());
        if (req.status() != null && !req.status().isBlank()) {
            user.setStatus(normalizeStatus(req.status()));
        }
        if (req.notes() != null) {
            user.setNotes(req.notes().trim());
        }
        if (req.allowedCounterIds() != null) {
            user.setAllowedCounterTokens(toCounterTokens(req.allowedCounterIds()));
        }
        if (req.loginConfig() != null && user.getLoginConfig() != null) {
            applyLoginConfig(user.getLoginConfig(), req.loginConfig(), req.roleId());
        }
        if (req.permissions() != null && user.getPermissions() != null) {
            mapper.applyPermissionsDto(user.getPermissions(), req.permissions());
            user.setRoleId(detectMatchingRole(user.getPermissions()));
        } else if (req.roleId() != null && !"custom".equalsIgnoreCase(req.roleId())) {
            roleRepository.findById(req.roleId().trim()).ifPresent(role -> {
                mapper.copyRolePermissionsToUser(role, user.getPermissions());
                user.setRoleId(role.getId());
            });
        }

        AdminUser saved = userRepository.save(user);
        return mapper.toUserDto(saved);
    }

    @Transactional
    public UserDto updateUserStatus(String id, String nextStatusRaw) {
        AdminUser user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        String nextStatus = normalizeStatus(nextStatusRaw);
        String prevStatus = user.getStatus();
        user.setStatus(nextStatus);
        if ("active".equals(nextStatus)) {
            user.getLoginConfig().setFailedAttempts(0);
            user.getPermissions().getClientAndStoreOps().setCanLoginToClient(true);
        }
        AdminUser saved = userRepository.save(user);
        auditService.record(
            "Admin Console",
            saved.getFullName(),
            saved.getId(),
            "user_auth",
            "active".equals(nextStatus) ? "Account Activated / Unlocked" : "Account " + nextStatus,
            "Changed " + saved.getUsername() + " status from " + prevStatus + " to " + nextStatus + "."
        );
        return mapper.toUserDto(saved);
    }

    @Transactional
    public void deleteUser(String id) {
        AdminUser user = userRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("User not found: " + id));
        List<CounterPolicyEntity> linkedCounters = counterRepository.findByActiveUserId(id);
        for (CounterPolicyEntity cp : linkedCounters) {
            cp.setActiveUserId(null);
            cp.setSessionStartedAt(null);
            counterRepository.save(cp);
        }
        userRepository.delete(user);
        auditService.record(
            "Admin Console",
            user.getFullName() + " (" + user.getUsername() + ")",
            user.getId(),
            "user_auth",
            "Removed Client POS User",
            "Deleted user profile and cleared active counter sessions."
        );
    }

    public List<RoleBlueprintDto> listRoles() {
        return roleRepository.findAllByOrderByIdAsc().stream()
            .map(mapper::toRoleDto)
            .toList();
    }

    @Transactional
    public List<UserDto> bulkApplyRole(BulkApplyRoleRequest req) {
        RoleBlueprintEntity role = roleRepository.findById(req.roleId().trim())
            .orElseThrow(() -> new ResourceNotFoundException("Role template not found: " + req.roleId()));

        List<AdminUser> users = userRepository.findAllById(req.userIds());
        boolean overrideCap = "supervisor".equals(role.getId()) || "manager".equals(role.getId());
        for (AdminUser user : users) {
            mapper.copyRolePermissionsToUser(role, user.getPermissions());
            user.setRoleId(role.getId());
            user.getLoginConfig().setCanApproveSupervisorOverrides(overrideCap);
        }
        userRepository.saveAll(users);
        auditService.record(
            "Admin Console",
            users.size() + " Client Users",
            null,
            "role_template",
            "Bulk Applied Role: " + role.getName(),
            "Updated " + users.size() + " user profiles to " + role.getId() + " baseline."
        );
        return listUsers();
    }

    @Transactional
    public List<CounterPolicyDto> listCounters(boolean syncFromClient) {
        if (syncFromClient) {
            var remoteCounters = clientBridge.fetchRemoteCounters();
            for (var rc : remoteCounters) {
                CounterPolicyEntity entity = counterRepository.findById(rc.id()).orElseGet(() -> {
                    CounterPolicyEntity created = new CounterPolicyEntity();
                    created.setId(rc.id());
                    return created;
                });
                clientBridge.mergeRemoteState(entity, rc);
                counterRepository.save(entity);
            }
        }
        return counterRepository.findAllByOrderByIdAsc().stream()
            .map(mapper::toCounterDto)
            .toList();
    }

    @Transactional
    public CounterPolicyDto updateCounterPolicy(Long id, UpdateCounterPolicyRequest req) {
        CounterPolicyEntity counter = counterRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Counter not found: " + id));

        if (req.activeUserId() != null) {
            String uid = req.activeUserId().isBlank() ? null : req.activeUserId().trim();
            counter.setActiveUserId(uid);
            counter.setSessionStartedAt(
                uid == null
                    ? null
                    : (req.sessionStartedAt() != null && !req.sessionStartedAt().isBlank()
                        ? req.sessionStartedAt().trim()
                        : TIME_ONLY.format(LocalDateTime.now()))
            );
        }
        if (req.requirePinQuickSwitch() != null) {
            counter.setRequirePinQuickSwitch(req.requirePinQuickSwitch());
        }
        if (req.idleLockMinutes() != null) {
            counter.setIdleLockMinutes(Math.max(1, req.idleLockMinutes()));
        }
        if (req.restrictToAssignedUsers() != null) {
            counter.setRestrictToAssignedUsers(req.restrictToAssignedUsers());
        }

        CounterPolicyEntity saved = counterRepository.save(counter);
        auditService.record(
            "Admin Console",
            saved.getName(),
            saved.getActiveUserId(),
            "counter_session",
            "Updated Counter Session Policy",
            "Active operator=" + (saved.getActiveUserId() != null ? saved.getActiveUserId() : "Signed Out")
                + ", restrictAssigned=" + saved.isRestrictToAssignedUsers()
                + ", idleLock=" + saved.getIdleLockMinutes() + "m"
        );
        return mapper.toCounterDto(saved);
    }

    private void applyLoginConfig(UserLoginConfigEntity lc, LoginConfigDto dto, String roleId) {
        if (dto == null) {
            lc.setPasswordUpdatedAt(LocalDate.now().toString());
            lc.setCanApproveSupervisorOverrides("supervisor".equals(roleId) || "manager".equals(roleId));
            return;
        }
        if (dto.authMethod() != null && !dto.authMethod().isBlank()) {
            lc.setAuthMethod(dto.authMethod().trim());
        }
        if (dto.passwordValue() != null && !dto.passwordValue().isBlank()) {
            lc.setPasswordValue(dto.passwordValue());
        }
        if (dto.quickPin() != null && !dto.quickPin().isBlank()) {
            lc.setQuickPin(dto.quickPin().trim());
        }
        lc.setForcePasswordReset(dto.forcePasswordReset());
        lc.setFailedAttempts(Math.max(0, dto.failedAttempts()));
        lc.setPasswordUpdatedAt(
            dto.passwordUpdatedAt() != null && !dto.passwordUpdatedAt().isBlank()
                ? dto.passwordUpdatedAt()
                : LocalDate.now().toString()
        );
        lc.setCanApproveSupervisorOverrides(dto.canApproveSupervisorOverrides());
    }

    private List<String> toCounterTokens(List<Object> raw) {
        if (raw == null || raw.isEmpty()) {
            return new ArrayList<>(List.of("1"));
        }
        List<String> tokens = new ArrayList<>();
        for (Object item : raw) {
            if (item == null) continue;
            String s = String.valueOf(item).trim();
            if ("ALL".equalsIgnoreCase(s)) {
                return new ArrayList<>(List.of("ALL"));
            }
            if (!s.isBlank() && !tokens.contains(s)) {
                tokens.add(s);
            }
        }
        return tokens.isEmpty() ? new ArrayList<>(List.of("ALL")) : tokens;
    }

    private String detectMatchingRole(UserPermissionEntity userPerms) {
        PermissionsDto userDto = mapper.toPermissionsDto(
            userPerms.getBilling(),
            userPerms.getBillEditBeforePrint(),
            userPerms.getBillEditAfterPrint(),
            userPerms.getTokenControl(),
            userPerms.getPrintAndReprint(),
            userPerms.getPaymentControl(),
            userPerms.getClientAndStoreOps()
        );
        for (RoleBlueprintEntity role : roleRepository.findAllByOrderByIdAsc()) {
            PermissionsDto roleDto = mapper.toRoleDto(role).permissions();
            if (userDto.equals(roleDto)) {
                return role.getId();
            }
        }
        return "custom";
    }

    private String normalizeStatus(String status) {
        if ("suspended".equalsIgnoreCase(status)) return "suspended";
        if ("locked".equalsIgnoreCase(status)) return "locked";
        return "active";
    }

    private String generateUserId() {
        for (int i = 0; i < 15; i++) {
            String candidate = "USR-" + ThreadLocalRandom.current().nextInt(100, 999);
            if (!userRepository.existsById(candidate)) {
                return candidate;
            }
        }
        return "USR-" + (System.currentTimeMillis() % 10000);
    }
}
