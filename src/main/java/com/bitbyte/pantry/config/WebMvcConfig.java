package com.bitbyte.pantry.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.bitbyte.pantry.auth.security.AuthInterceptor;

import lombok.RequiredArgsConstructor;

/**
 * Регистрация JWT/API-key-интерсептора и CORS.
 *
 * <p>Публичные эндпоинты перечислены в {@link #PUBLIC_PATHS}. Всё остальное под
 * {@code /api/v1/**} требует валидный access token или API-ключ поставщика.
 */
@Configuration
@RequiredArgsConstructor
public class WebMvcConfig implements WebMvcConfigurer {

    private static final String API_V1 = "/api/v1";
    private static final String[] PUBLIC_PATHS = {
            API_V1 + "/auth/register",
            API_V1 + "/auth/signup",
            API_V1 + "/auth/login",
            API_V1 + "/auth/refresh",
            API_V1 + "/auth/logout",
            API_V1 + "/auth/invite/**",
            API_V1 + "/auth/telegram",
            API_V1 + "/deployment/status"
    };

    private final AuthInterceptor authInterceptor;
    private final CorsProperties corsProperties;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor)
                .addPathPatterns(API_V1 + "/**")
                .excludePathPatterns(PUBLIC_PATHS);
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins(corsProperties.allowedOrigins().toArray(String[]::new))
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("*")
                .allowCredentials(true)
                .maxAge(3600);
    }
}
