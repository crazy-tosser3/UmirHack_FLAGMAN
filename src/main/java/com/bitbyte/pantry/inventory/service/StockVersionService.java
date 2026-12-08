package com.bitbyte.pantry.inventory.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import com.bitbyte.pantry.tenant.TenantContext;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StockVersionService {
    private static final Logger log = LoggerFactory.getLogger(StockVersionService.class);
    private static final String KEY = "inventory:stock-version";

    private final StringRedisTemplate redis;

    public Long next() {
        try {
            return redis.opsForValue().increment(KEY + ":" + TenantContext.current());
        } catch (RuntimeException e) {
            log.warn("Не удалось увеличить версию склада: {}", e.getMessage());
            return null;
        }
    }
}
