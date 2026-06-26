package com.xinke.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auth")
public class AuthProperties {

    private String smsCode = "123456";
    private int smsExpireMinutes = 5;
    private int tokenTtlHours = 24;

    public String getSmsCode() {
        return smsCode;
    }

    public void setSmsCode(String smsCode) {
        this.smsCode = smsCode;
    }

    public int getSmsExpireMinutes() {
        return smsExpireMinutes;
    }

    public void setSmsExpireMinutes(int smsExpireMinutes) {
        this.smsExpireMinutes = smsExpireMinutes;
    }

    public int getTokenTtlHours() {
        return tokenTtlHours;
    }

    public void setTokenTtlHours(int tokenTtlHours) {
        this.tokenTtlHours = tokenTtlHours;
    }
}

