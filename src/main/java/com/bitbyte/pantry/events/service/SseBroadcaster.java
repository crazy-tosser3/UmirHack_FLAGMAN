package com.bitbyte.pantry.events.service;

import java.io.IOException;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.bitbyte.pantry.tenant.TenantContext;

/**
 * Подписчики живут в памяти одного инстанса. События доставляются только
 * клиентам того же ресторана; для нескольких инстансов нужен Redis Pub/Sub.
 */
@Component
public class SseBroadcaster {
    private record Subscriber(UUID restaurantId, SseEmitter emitter) {
    }

    private final List<Subscriber> subscribers = new CopyOnWriteArrayList<>();

    public SseEmitter subscribe(UUID restaurantId) {
        SseEmitter emitter = new SseEmitter(0L);
        Subscriber subscriber = new Subscriber(restaurantId, emitter);
        subscribers.add(subscriber);
        emitter.onCompletion(() -> subscribers.remove(subscriber));
        emitter.onTimeout(() -> subscribers.remove(subscriber));
        emitter.onError(e -> subscribers.remove(subscriber));
        try {
            emitter.send(SseEmitter.event().comment("connected"));
        } catch (IOException e) {
            subscribers.remove(subscriber);
        }
        return emitter;
    }

    public void publish(String event, Object payload) {
        UUID restaurantId = TenantContext.current();
        for (Subscriber subscriber : subscribers) {
            if (!subscriber.restaurantId().equals(restaurantId)) {
                continue;
            }
            try {
                subscriber.emitter().send(SseEmitter.event().name(event).data(payload, MediaType.APPLICATION_JSON));
            } catch (IOException | IllegalStateException e) {
                subscribers.remove(subscriber);
            }
        }
    }

    // Держит соединение открытым через прокси
    @Scheduled(fixedRate = 25_000)
    public void heartbeat() {
        for (Subscriber subscriber : subscribers) {
            try {
                subscriber.emitter().send(SseEmitter.event().comment("ping"));
            } catch (IOException | IllegalStateException e) {
                subscribers.remove(subscriber);
            }
        }
    }
}
