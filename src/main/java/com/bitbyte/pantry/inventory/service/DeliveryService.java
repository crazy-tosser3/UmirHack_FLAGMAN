package com.bitbyte.pantry.inventory.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.bitbyte.pantry.catalog.entity.IngredientEntity;
import com.bitbyte.pantry.catalog.repository.IngredientRepository;
import com.bitbyte.pantry.common.dto.ValidationErrorDetail;
import com.bitbyte.pantry.common.exception.ApiException;
import com.bitbyte.pantry.common.idempotency.IdempotencyService;
import com.bitbyte.pantry.common.projection.IdCount;
import com.bitbyte.pantry.common.transaction.Transactions;
import com.bitbyte.pantry.common.util.Hashes;
import com.bitbyte.pantry.common.util.Paging;
import com.bitbyte.pantry.events.event.InventoryEvents;
import com.bitbyte.pantry.inventory.dto.CreateDeliveryRequest;
import com.bitbyte.pantry.inventory.dto.DeliveryPageResponse;
import com.bitbyte.pantry.inventory.dto.DeliveryResponse;
import com.bitbyte.pantry.inventory.entity.DeliveryEntity;
import com.bitbyte.pantry.inventory.entity.StockBatchEntity;
import com.bitbyte.pantry.inventory.entity.StockMovementEntity;
import com.bitbyte.pantry.inventory.model.MovementType;
import com.bitbyte.pantry.inventory.repository.DeliveryRepository;
import com.bitbyte.pantry.inventory.repository.StockBatchRepository;
import com.bitbyte.pantry.inventory.repository.StockMovementRepository;
import com.bitbyte.pantry.supply.service.SupplyPlanService;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class DeliveryService {
    private static final String SCOPE = "delivery";
    private static final Duration MAX_CLOCK_SKEW = Duration.ofMinutes(5);

    private final DeliveryRepository deliveryRepo;
    private final StockBatchRepository batchRepo;
    private final StockMovementRepository movementRepo;
    private final IngredientRepository ingredientRepo;
    private final IdempotencyService idempotency;
    private final StockVersionService versions;
    private final ApplicationEventPublisher events;
    private final Transactions tx;
    private final SupplyPlanService supplyPlanService;

    private record Result(UUID deliveryId, boolean created, Set<UUID> ingredientIds) {
    }

    public DeliveryResponse create(CreateDeliveryRequest req, String idempotencyKey) {
        Instant now = Instant.now();
        validate(req, now);
        String number = req.getDeliveryNumber().trim();
        String hash = requestHash(number, req);

        Result result = tx.write(status -> {
            var previous = idempotency.findPrevious(SCOPE, idempotencyKey, hash);
            if (previous.isPresent()) {
                return new Result(previous.get(), false, Set.of());
            }
            if (deliveryRepo.existsByDeliveryNumber(number)) {
                throw new ApiException(HttpStatus.CONFLICT, "DELIVERY_ALREADY_EXISTS",
                        "Поставка с номером " + number + " уже зарегистрирована");
            }

            Set<UUID> ingredientIds = req.getItems().stream()
                    .map(CreateDeliveryRequest.Item::getIngredientId)
                    .collect(Collectors.toCollection(LinkedHashSet::new));
            Map<UUID, IngredientEntity> ingredients = ingredientRepo.findAllById(ingredientIds).stream()
                    .collect(Collectors.toMap(IngredientEntity::getId, Function.identity()));
            List<UUID> missing = ingredientIds.stream().filter(id -> !ingredients.containsKey(id)).toList();
            if (!missing.isEmpty()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "INGREDIENT_NOT_FOUND", "Ингредиент не найден", missing);
            }

            DeliveryEntity delivery = deliveryRepo.save(new DeliveryEntity(number, req.getReceivedAt()));
            for (CreateDeliveryRequest.Item item : req.getItems()) {
                StockBatchEntity batch = batchRepo.save(new StockBatchEntity(
                        delivery, ingredients.get(item.getIngredientId()), item.getQuantity(), item.getExpiresAt()));
                movementRepo.save(new StockMovementEntity(batch, MovementType.RECEIPT, item.getQuantity()));
            }
            if (req.getSupplyPlanId() != null) {
                supplyPlanService.fulfill(req.getSupplyPlanId(), delivery.getId());
            }
            idempotency.remember(SCOPE, idempotencyKey, hash, delivery.getId());
            return new Result(delivery.getId(), true, ingredientIds);
        });

        if (result.created()) {
            events.publishEvent(new InventoryEvents.DeliveryCreated(result.deliveryId(), number, result.ingredientIds()));
            events.publishEvent(new InventoryEvents.StockChanged(result.ingredientIds(), versions.next()));
        }
        return getById(result.deliveryId());
    }

    public DeliveryPageResponse getDeliveries(int page, int limit, String search, Instant from, Instant to) {
        Paging.checkRange(from, to);
        Pageable pageable = Paging.pageable(page, limit, Sort.by(Sort.Direction.DESC, "receivedAt"));

        Specification<DeliveryEntity> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (search != null && !search.isBlank()) {
                p.add(cb.like(cb.lower(root.get("deliveryNumber")), Paging.likePattern(search), '\\'));
            }
            if (from != null) {
                p.add(cb.greaterThanOrEqualTo(root.get("receivedAt"), from));
            }
            if (to != null) {
                p.add(cb.lessThanOrEqualTo(root.get("receivedAt"), to));
            }
            return cb.and(p.toArray(Predicate[]::new));
        };

        return tx.read(status -> {
            Page<DeliveryEntity> result = deliveryRepo.findAll(spec, pageable);
            Map<UUID, Long> counts = IdCount.toMap(batchRepo.countByDeliveryIds(
                    result.getContent().stream().map(DeliveryEntity::getId).toList()));

            DeliveryPageResponse response = new DeliveryPageResponse();
            response.setItems(result.map(d -> {
                DeliveryPageResponse.Item item = new DeliveryPageResponse.Item();
                item.setId(d.getId());
                item.setDeliveryNumber(d.getDeliveryNumber());
                item.setReceivedAt(d.getReceivedAt());
                item.setStatus(d.getStatus().name().toLowerCase(Locale.ROOT));
                item.setItemsCount(counts.getOrDefault(d.getId(), 0L).intValue());
                return item;
            }).getContent());
            response.setPage(page);
            response.setLimit(limit);
            response.setTotal(result.getTotalElements());
            return response;
        });
    }

    public DeliveryResponse getById(UUID deliveryId) {
        return tx.read(status -> {
            DeliveryEntity delivery = deliveryRepo.findById(deliveryId)
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "DELIVERY_NOT_FOUND", "Поставка не найдена"));

            DeliveryResponse response = new DeliveryResponse();
            response.setId(delivery.getId());
            response.setDeliveryNumber(delivery.getDeliveryNumber());
            response.setCreatedAt(delivery.getCreatedAt());
            response.setReceivedAt(delivery.getReceivedAt());
            response.setStatus(delivery.getStatus().name().toLowerCase());
            response.setItems(batchRepo.findByDeliveryIdOrderByExpiresAt(deliveryId).stream().map(b -> {
                DeliveryResponse.Item item = new DeliveryResponse.Item();
                item.setBatchId(b.getId());
                item.setIngredientId(b.getIngredient().getId());
                item.setReceivedQuantity(b.getReceivedQuantity());
                item.setRemainingQuantity(b.getRemainingQuantity());
                item.setExpiresAt(b.getExpiresAt());
                return item;
            }).toList());
            return response;
        });
    }

    private static void validate(CreateDeliveryRequest req, Instant now) {
        if (req.getReceivedAt().isAfter(now.plus(MAX_CLOCK_SKEW))) {
            throw Paging.validation("receivedAt не может быть в будущем");
        }
        // Политика приемки: просроченный товар не принимается
        List<ValidationErrorDetail> expired = new ArrayList<>();
        for (int i = 0; i < req.getItems().size(); i++) {
            if (!req.getItems().get(i).getExpiresAt().isAfter(now)) {
                ValidationErrorDetail d = new ValidationErrorDetail();
                d.setField("items[" + i + "].expiresAt");
                d.setReason("already_expired");
                expired.add(d);
            }
        }
        if (!expired.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", "Поставка содержит просроченные партии", expired);
        }
    }

    private static String requestHash(String number, CreateDeliveryRequest req) {
        StringBuilder sb = new StringBuilder(number).append('|').append(req.getReceivedAt());
        for (CreateDeliveryRequest.Item item : req.getItems()) {
            sb.append('|').append(item.getIngredientId())
                    .append(':').append(item.getQuantity().stripTrailingZeros().toPlainString())
                    .append(':').append(item.getExpiresAt());
        }
        return Hashes.sha256(sb.toString());
    }
}
