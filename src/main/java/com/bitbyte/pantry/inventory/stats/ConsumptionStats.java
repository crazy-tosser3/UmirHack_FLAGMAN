package com.bitbyte.pantry.inventory.stats;

import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Component;

import com.bitbyte.pantry.common.projection.IdSum;
import com.bitbyte.pantry.inventory.model.MovementType;
import com.bitbyte.pantry.inventory.repository.StockMovementRepository;

import lombok.RequiredArgsConstructor;

// Средний расход ингредиентов под заказы за последние 7 дней (или с первого заказа, если данных меньше).
// Окно не короче суток: расход за час пик, растянутый на 24 часа, завышает прогнозы и закупки в разы
@Component
@RequiredArgsConstructor
public class ConsumptionStats {
    public static final Duration WINDOW = Duration.ofDays(7);
    private static final Duration MIN_WINDOW = Duration.ofDays(1);

    private final StockMovementRepository movementRepo;

    public Map<UUID, Double> ratesPerSecond(Instant now) {
        Instant first = movementRepo.firstAt(MovementType.ORDER_CONSUMPTION);
        if (first == null) {
            return Map.of();
        }
        Instant since = now.minus(WINDOW);
        Duration window = Duration.between(first.isAfter(since) ? first : since, now);
        if (window.compareTo(MIN_WINDOW) < 0) {
            window = MIN_WINDOW;
        }

        Map<UUID, Double> rates = new HashMap<>();
        for (IdSum row : movementRepo.totalsSince(MovementType.ORDER_CONSUMPTION, since)) {
            rates.put(row.getId(), row.getTotal().doubleValue() / window.toSeconds());
        }
        return rates;
    }
}
