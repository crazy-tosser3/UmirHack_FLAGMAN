package com.bitbyte.pantry.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Включает асинхронное выполнение (слушатели событий) и планировщик
 * (проверка сроков годности, heartbeat SSE, симулятор).
 */
@Configuration
@EnableAsync
@EnableScheduling
public class AsyncConfig {
}
