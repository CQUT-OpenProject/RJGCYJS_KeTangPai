package com.xinke.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auth")
public class AuthProperties {

    private int smsCodeLength = 6;
    private int smsExpireMinutes = 5;
    private int smsRateLimitSeconds = 60;
    private boolean smsDebugEnabled = true;
    private int imageCaptchaLength = 4;
    private int imageCaptchaExpireMinutes = 5;
    private int tokenTtlHours = 24;

    public int getSmsCodeLength() {
        return smsCodeLength;
    }

    public void setSmsCodeLength(int smsCodeLength) {
        this.smsCodeLength = smsCodeLength;
    }

    public int getSmsExpireMinutes() {
        return smsExpireMinutes;
    }

    public void setSmsExpireMinutes(int smsExpireMinutes) {
        this.smsExpireMinutes = smsExpireMinutes;
    }

    public int getSmsRateLimitSeconds() {
        return smsRateLimitSeconds;
    }

    public void setSmsRateLimitSeconds(int smsRateLimitSeconds) {
        this.smsRateLimitSeconds = smsRateLimitSeconds;
    }

    public boolean isSmsDebugEnabled() {
        return smsDebugEnabled;
    }

    public void setSmsDebugEnabled(boolean smsDebugEnabled) {
        this.smsDebugEnabled = smsDebugEnabled;
    }

    public int getImageCaptchaLength() {
        return imageCaptchaLength;
    }

    public void setImageCaptchaLength(int imageCaptchaLength) {
        this.imageCaptchaLength = imageCaptchaLength;
    }

    public int getImageCaptchaExpireMinutes() {
        return imageCaptchaExpireMinutes;
    }

    public void setImageCaptchaExpireMinutes(int imageCaptchaExpireMinutes) {
        this.imageCaptchaExpireMinutes = imageCaptchaExpireMinutes;
    }

    public int getTokenTtlHours() {
        return tokenTtlHours;
    }

    public void setTokenTtlHours(int tokenTtlHours) {
        this.tokenTtlHours = tokenTtlHours;
    }
}

