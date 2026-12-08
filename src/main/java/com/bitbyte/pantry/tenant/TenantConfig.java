package com.bitbyte.pantry.tenant;

import org.hibernate.cfg.AvailableSettings;
import org.springframework.boot.hibernate.autoconfigure.HibernatePropertiesCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Включает discriminator-based multitenancy Hibernate: все сущности с
 * {@code @TenantId} автоматически фильтруются по текущему ресторану.
 */
@Configuration
public class TenantConfig {

    @Bean
    HibernatePropertiesCustomizer tenantIdentifierCustomizer(TenantIdentifierResolver resolver) {
        return properties -> properties.put(AvailableSettings.MULTI_TENANT_IDENTIFIER_RESOLVER, resolver);
    }
}
