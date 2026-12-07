package com.bitbyte.pantry.events.listener;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import com.bitbyte.pantry.events.dto.DeliveryCreatedEvent;
import com.bitbyte.pantry.events.dto.OffersUpdatedEvent;
import com.bitbyte.pantry.events.dto.OrderConfirmedEvent;
import com.bitbyte.pantry.events.dto.StockUpdatedEvent;
import com.bitbyte.pantry.events.dto.StopListUpdatedEvent;
import com.bitbyte.pantry.events.event.InventoryEvents;
import com.bitbyte.pantry.events.service.SseBroadcaster;
import com.bitbyte.pantry.menu.service.StopListService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class InventoryEventListener {
    private static final Logger log = LoggerFactory.getLogger(InventoryEventListener.class);

    private final SseBroadcaster broadcaster;
    private final StopListService stopListService;

    @EventListener(ApplicationReadyEvent.class)
    public void onStartup() {
        stopListService.recompute();
    }

    @Async
    @EventListener
    public void onStockChanged(InventoryEvents.StockChanged event) {
        StockUpdatedEvent stock = new StockUpdatedEvent();
        stock.setStockVersion(event.stockVersion() != null ? event.stockVersion() : 0);
        stock.setIngredientIds(List.copyOf(event.ingredientIds()));
        broadcaster.publish("stock.updated", stock);

        refreshStopList(Set.of());
    }

    @Async
    @EventListener
    public void onManualStopChanged(InventoryEvents.ManualStopChanged event) {
        // Блюдо могло уже стоять в стоп-листе по остаткам, но клиентам все равно нужно обновить причины
        refreshStopList(Set.of(event.dishId()));
    }

    private void refreshStopList(Set<UUID> alwaysAffected) {
        try {
            Set<UUID> changed = new HashSet<>(stopListService.recompute());
            changed.addAll(alwaysAffected);
            if (!changed.isEmpty()) {
                StopListUpdatedEvent stopList = new StopListUpdatedEvent();
                stopList.setUpdatedAt(Instant.now());
                stopList.setAffectedDishIds(List.copyOf(changed));
                broadcaster.publish("stop-list.updated", stopList);
            }
        } catch (RuntimeException e) {
            log.error("Ошибка пересчета стоп-листа", e);
        }

        OffersUpdatedEvent offers = new OffersUpdatedEvent();
        offers.setGeneratedAt(Instant.now());
        broadcaster.publish("offers.updated", offers);
    }

    @Async
    @EventListener
    public void onDeliveryCreated(InventoryEvents.DeliveryCreated event) {
        DeliveryCreatedEvent payload = new DeliveryCreatedEvent();
        payload.setDeliveryId(event.deliveryId());
        payload.setDeliveryNumber(event.deliveryNumber());
        payload.setIngredientIds(List.copyOf(event.ingredientIds()));
        broadcaster.publish("delivery.created", payload);
    }

    @Async
    @EventListener
    public void onOrderConfirmed(InventoryEvents.OrderConfirmed event) {
        OrderConfirmedEvent payload = new OrderConfirmedEvent();
        payload.setOrderId(event.orderId());
        payload.setExternalOrderId(event.externalOrderId());
        broadcaster.publish("order.confirmed", payload);
    }

    @Async
    @EventListener
    public void onBatchExpiring(InventoryEvents.BatchExpiring event) {
        broadcaster.publish("batch.expiring", event.payload());
    }

    @Async
    @EventListener
    public void onBatchExpired(InventoryEvents.BatchExpired event) {
        broadcaster.publish("batch.expired", event.payload());
    }
}
