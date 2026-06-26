package com.xinke.common.auth;

import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.config.AuthProperties;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

@Component
public class AuthTokenService {

    private static final String PREFIX = "xinke.";

    private final AuthProperties authProperties;

    public AuthTokenService(AuthProperties authProperties) {
        this.authProperties = authProperties;
    }

    public String createToken(String userId, String role) {
        long expireAt = Instant.now().plusSeconds(authProperties.getTokenTtlHours() * 3600L).getEpochSecond();
        String payload = userId + ":" + role + ":" + expireAt;
        return PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(payload.getBytes(StandardCharsets.UTF_8));
    }

    public AuthUser parseBearerToken(String authorization) {
        if (!StringUtils.hasText(authorization) || !authorization.startsWith("Bearer ")) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED);
        }
        return parseToken(authorization.substring("Bearer ".length()).trim());
    }

    public AuthUser parseToken(String token) {
        if (!StringUtils.hasText(token) || !token.startsWith(PREFIX)) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED);
        }
        try {
            String encoded = token.substring(PREFIX.length());
            String payload = new String(Base64.getUrlDecoder().decode(encoded), StandardCharsets.UTF_8);
            String[] parts = payload.split(":");
            if (parts.length != 3) {
                throw new BusinessException(ResponseCode.UNAUTHORIZED);
            }
            long expireAt = Long.parseLong(parts[2]);
            if (Instant.now().getEpochSecond() > expireAt) {
                throw new BusinessException(ResponseCode.UNAUTHORIZED, "Token已过期");
            }
            return new AuthUser(parts[0], parts[1]);
        } catch (IllegalArgumentException exception) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED);
        }
    }
}

