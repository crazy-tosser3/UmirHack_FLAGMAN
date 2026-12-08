package com.bitbyte.pantry.auth.service;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;

import org.springframework.stereotype.Service;

import com.bitbyte.pantry.auth.config.AuthProperties;
import com.bitbyte.pantry.auth.entity.UserEntity;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.security.Keys;

@Service
public class JwtService {
    private static final String ALGORITHM = "HS256";

    private final AuthProperties props;
    private final SecretKey key;

    public JwtService(AuthProperties props) {
        this.props = props;
        this.key = Keys.hmacShaKeyFor(props.jwtSigningKey().getBytes(StandardCharsets.UTF_8));
    }

    public String generateAccessToken(UserEntity user) {
        return generateAccessToken(user, null, user.getOrgId(), user.getRole());
    }

    public String generateAccessToken(UserEntity user, UUID restaurantId, UUID orgId, com.bitbyte.pantry.auth.model.Role role) {
        Instant now = Instant.now();
        var builder = Jwts.builder()
                .issuer(props.jwtIssuer())
                .audience().add(props.jwtAudience()).and()
                .subject(user.getId().toString())
                .id(UUID.randomUUID().toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(props.accessTtl())))
                .claim("role", role.name().toLowerCase())
                .claim("acc", user.getAccountId());
        if (orgId != null) {
            builder.claim("org", orgId);
        }
        if (restaurantId != null) {
            builder.claim("rst", restaurantId);
        }
        return builder.signWith(key, Jwts.SIG.HS256).compact();
    }

    public Claims parse(String token) {
        Jws<Claims> jws = Jwts.parser()
                .verifyWith(key)
                .requireIssuer(props.jwtIssuer())
                .requireAudience(props.jwtAudience())
                .build()
                .parseSignedClaims(token);

        if (!ALGORITHM.equals(jws.getHeader().getAlgorithm())) {
            throw new UnsupportedJwtException("Unexpected JWT algorithm");
        }
        return jws.getPayload();
    }

    public long accessTtlSeconds() {
        return props.accessTtl().toSeconds();
    }
}
