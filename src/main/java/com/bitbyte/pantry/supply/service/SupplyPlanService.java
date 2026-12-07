package com.bitbyte.pantry.supply.service;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.bitbyte.pantry.auth.entity.UserEntity;
import com.bitbyte.pantry.auth.model.Role;
import com.bitbyte.pantry.auth.repository.UserRepository;
import com.bitbyte.pantry.catalog.entity.IngredientEntity;
import com.bitbyte.pantry.catalog.repository.IngredientRepository;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.common.projection.IdCount;
import com.bitbyte.pantry.common.util.Enums;
import com.bitbyte.pantry.common.util.Paging;
import com.bitbyte.pantry.supply.dto.CreateSupplyPlanRequest;
import com.bitbyte.pantry.supply.dto.SupplyPlanPageResponse;
import com.bitbyte.pantry.supply.dto.SupplyPlanResponse;
import com.bitbyte.pantry.supply.entity.SupplyPlanEntity;
import com.bitbyte.pantry.supply.entity.SupplyPlanItemEntity;
import com.bitbyte.pantry.supply.model.SupplyPlanStatus;
import com.bitbyte.pantry.supply.repository.SupplyPlanItemRepository;
import com.bitbyte.pantry.supply.repository.SupplyPlanRepository;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

/**
 * Заявки поставщиков: что и когда они собираются привезти.
 */
@Service
@RequiredArgsConstructor
public class SupplyPlanService {

    private final SupplyPlanRepository planRepo;
    private final SupplyPlanItemRepository itemRepo;
    private final IngredientRepository ingredientRepo;
    private final UserRepository userRepo;

    private static final DateTimeFormatter NUMBER_DATE =
            DateTimeFormatter.ofPattern("yyyyMMdd").withZone(ZoneOffset.UTC);

    @Transactional
    public SupplyPlanResponse create(UUID supplierId, CreateSupplyPlanRequest req) {
        Instant now = Instant.now();
        if (!req.getPlannedAt().isAfter(now)) {
            throw Paging.validation("plannedAt должен быть в будущем");
        }

        UserEntity supplier = supplier(supplierId);
        Set<UUID> ingredientIds = new LinkedHashSet<>();
        List<UUID> duplicates = new ArrayList<>();
        for (CreateSupplyPlanRequest.Item item : req.getItems()) {
            if (!ingredientIds.add(item.getIngredientId())) {
                duplicates.add(item.getIngredientId());
            }
        }
        if (!duplicates.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR",
                    "items: ингредиент указан более одного раза", duplicates);
        }

        Map<UUID, IngredientEntity> ingredients = ingredientRepo.findAllById(ingredientIds).stream()
                .collect(Collectors.toMap(IngredientEntity::getId, Function.identity()));
        List<UUID> missing = ingredientIds.stream().filter(id -> !ingredients.containsKey(id)).toList();
        if (!missing.isEmpty()) {
            throw new ApiException(HttpStatus.NOT_FOUND, "INGREDIENT_NOT_FOUND", "Ингредиент не найден", missing);
        }

        SupplyPlanEntity plan = new SupplyPlanEntity(supplier, nextNumber(), req.getPlannedAt(), normalizeComment(req.getComment()));
        for (CreateSupplyPlanRequest.Item item : req.getItems()) {
            plan.addItem(new SupplyPlanItemEntity(plan, ingredients.get(item.getIngredientId()), item.getQuantity()));
        }
        return toResponse(planRepo.saveAndFlush(plan));
    }

    @Transactional(readOnly = true)
    public SupplyPlanPageResponse getOwnPlans(UUID supplierId, int page, int limit, String status) {
        return getPage(supplierId, null, parseStatus(status), null, null, null, page, limit);
    }

    @Transactional(readOnly = true)
    public SupplyPlanResponse getOwnPlan(UUID supplierId, UUID planId) {
        return toResponse(planRepo.findByIdAndSupplierId(planId, supplierId)
                .orElseThrow(SupplyPlanService::notFound));
    }

    @Transactional
    public SupplyPlanResponse cancel(UUID supplierId, UUID planId) {
        SupplyPlanEntity plan = planRepo.findByIdAndSupplierId(planId, supplierId)
                .orElseThrow(SupplyPlanService::notFound);
        if (plan.getStatus() == SupplyPlanStatus.FULFILLED) {
            throw new ApiException(HttpStatus.CONFLICT, "SUPPLY_PLAN_ALREADY_FULFILLED",
                    "Заявка уже принята и не может быть отменена");
        }
        if (plan.getStatus() == SupplyPlanStatus.PLANNED) {
            plan.setStatus(SupplyPlanStatus.CANCELLED);
            planRepo.saveAndFlush(plan);
        }
        return toResponse(plan);
    }

    @Transactional
    public void fulfill(UUID planId, UUID deliveryId) {
        SupplyPlanEntity plan = planRepo.findById(planId).orElseThrow(SupplyPlanService::notFound);
        if (plan.getStatus() == SupplyPlanStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "SUPPLY_PLAN_CANCELLED",
                    "Заявка отменена поставщиком и не может быть принята");
        }
        if (plan.getStatus() == SupplyPlanStatus.REJECTED) {
            throw new ApiException(HttpStatus.CONFLICT, "SUPPLY_PLAN_REJECTED",
                    "Заявка отклонена и не может быть принята");
        }
        if (plan.getStatus() == SupplyPlanStatus.FULFILLED) {
            return;
        }
        plan.setStatus(SupplyPlanStatus.FULFILLED);
        plan.setDeliveryId(deliveryId);
        planRepo.saveAndFlush(plan);
    }

    @Transactional
    public SupplyPlanResponse reject(UUID planId, String reason) {
        SupplyPlanEntity plan = planRepo.findById(planId).orElseThrow(SupplyPlanService::notFound);
        if (plan.getStatus() != SupplyPlanStatus.PLANNED) {
            throw new ApiException(HttpStatus.CONFLICT, "SUPPLY_PLAN_NOT_PLANNED",
                    "Отклонить можно только запланированную заявку");
        }
        plan.setStatus(SupplyPlanStatus.REJECTED);
        plan.setRejectionReason(normalizeComment(reason));
        return toResponse(planRepo.saveAndFlush(plan));
    }

    @Transactional(readOnly = true)
    public SupplyPlanPageResponse getAllPlans(UUID supplierId, String status, Instant from, Instant to,
            String search, int page, int limit) {
        Paging.checkRange(from, to);
        return getPage(null, supplierId, parseStatus(status), from, to, search, page, limit);
    }

    @Transactional(readOnly = true)
    public SupplyPlanResponse getPlan(UUID planId) {
        return toResponse(planRepo.findById(planId).orElseThrow(SupplyPlanService::notFound));
    }

    private SupplyPlanPageResponse getPage(UUID ownerId, UUID supplierFilter, SupplyPlanStatus status,
            Instant from, Instant to, String search, int page, int limit) {
        Specification<SupplyPlanEntity> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (ownerId != null) {
                p.add(cb.equal(root.get("supplier").get("id"), ownerId));
            }
            if (supplierFilter != null) {
                p.add(cb.equal(root.get("supplier").get("id"), supplierFilter));
            }
            if (status != null) {
                p.add(cb.equal(root.get("status"), status));
            }
            if (from != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("plannedAt"), from));
            }
            if (to != null) {
                p.add(cb.lessThanOrEqualTo(root.get("plannedAt"), to));
            }
            if (search != null && !search.isBlank()) {
                String pattern = Paging.likePattern(search);
                p.add(cb.or(
                        cb.like(cb.lower(root.get("supplier").get("name")), pattern, '\\'),
                        cb.like(cb.lower(root.get("supplier").get("email")), pattern, '\\')));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };

        Page<SupplyPlanEntity> result = planRepo.findAll(spec,
                Paging.pageable(page, limit, Sort.by(Sort.Direction.ASC, "plannedAt")));
        List<UUID> planIds = result.getContent().stream().map(SupplyPlanEntity::getId).toList();
        Map<UUID, Long> counts = planIds.isEmpty()
                ? Map.of()
                : IdCount.toMap(itemRepo.countByPlanIds(planIds));

        SupplyPlanPageResponse response = new SupplyPlanPageResponse();
        response.setItems(result.map(plan -> {
            SupplyPlanPageResponse.Item item = new SupplyPlanPageResponse.Item();
            item.setId(plan.getId());
            item.setSupplierId(plan.getSupplier().getId());
            item.setSupplierName(plan.getSupplier().getName());
            item.setPlanNumber(plan.getPlanNumber());
            item.setPlannedAt(plan.getPlannedAt());
            item.setStatus(statusValue(plan.getStatus()));
            item.setCreatedAt(plan.getCreatedAt());
            item.setItemsCount(counts.getOrDefault(plan.getId(), 0L).intValue());
            return item;
        }).getContent());
        response.setPage(page);
        response.setLimit(limit);
        response.setTotal(result.getTotalElements());
        return response;
    }

    private static SupplyPlanResponse toResponse(SupplyPlanEntity plan) {
        SupplyPlanResponse response = new SupplyPlanResponse();
        response.setId(plan.getId());
        response.setSupplierId(plan.getSupplier().getId());
        response.setSupplierName(plan.getSupplier().getName());
        response.setPlanNumber(plan.getPlanNumber());
        response.setDeliveryId(plan.getDeliveryId());
        response.setPlannedAt(plan.getPlannedAt());
        response.setStatus(statusValue(plan.getStatus()));
        response.setComment(plan.getComment());
        response.setRejectionReason(plan.getRejectionReason());
        response.setCreatedAt(plan.getCreatedAt());
        response.setUpdatedAt(plan.getUpdatedAt());
        response.setItems(plan.getItems().stream().map(item -> {
            SupplyPlanResponse.Item dto = new SupplyPlanResponse.Item();
            dto.setIngredientId(item.getIngredient().getId());
            dto.setIngredientName(item.getIngredient().getName());
            dto.setUnit(item.getIngredient().getUnit());
            dto.setQuantity(item.getQuantity());
            return dto;
        }).toList());
        return response;
    }

    private UserEntity supplier(UUID supplierId) {
        UserEntity user = userRepo.findById(supplierId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED",
                        "Требуется действительный access token"));
        if (user.getRole() != Role.SUPPLIER) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Заявки доступны только поставщикам");
        }
        return user;
    }

    private static SupplyPlanStatus parseStatus(String value) {
        return Enums.parseOrNull(SupplyPlanStatus.class, value, "status: допустимы planned, cancelled, fulfilled, rejected");
    }

    private static String normalizeComment(String comment) {
        return comment == null || comment.isBlank() ? null : comment.trim();
    }

    private String nextNumber() {
        String date = NUMBER_DATE.format(Instant.now());
        for (int i = 0; i < 10; i++) {
            String candidate = "SP-" + date + "-" + UUID.randomUUID().toString()
                    .substring(0, 4).toUpperCase(Locale.ROOT);
            if (!planRepo.existsByPlanNumber(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Не удалось сгенерировать номер заявки");
    }

    private static String statusValue(SupplyPlanStatus status) {
        return status.name().toLowerCase(java.util.Locale.ROOT);
    }

    private static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "SUPPLY_PLAN_NOT_FOUND", "Заявка поставщика не найдена");
    }
}
