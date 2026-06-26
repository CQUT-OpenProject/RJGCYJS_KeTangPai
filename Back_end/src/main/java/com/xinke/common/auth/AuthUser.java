package com.xinke.common.auth;

public class AuthUser {

    private final String id;
    private final String role;

    public AuthUser(String id, String role) {
        this.id = id;
        this.role = role;
    }

    public String getId() {
        return id;
    }

    public String getRole() {
        return role;
    }
}

