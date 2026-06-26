package com.xinke.common.auth;

import cn.dev33.satoken.stp.StpUtil;
import com.xinke.config.AuthProperties;
import org.springframework.stereotype.Component;

@Component
public class AuthTokenService {

    private final AuthProperties authProperties;

    public AuthTokenService(AuthProperties authProperties) {
        this.authProperties = authProperties;
    }

    public String createToken(String userId, String role) {
        StpUtil.login(userId, authProperties.getTokenTtlHours() * 3600L);
        return StpUtil.getTokenValue();
    }

    public AuthUser parseBearerToken(String authorization) {
        return currentUser();
    }

    public AuthUser parseToken(String token) {
        return currentUser();
    }

    public AuthUser currentUser() {
        String userId = StpUtil.getLoginIdAsString();
        String role = StpUtil.getRoleList().stream().findFirst().orElse("");
        return new AuthUser(userId, role);
    }

    public void logout() {
        StpUtil.logout();
    }
}

