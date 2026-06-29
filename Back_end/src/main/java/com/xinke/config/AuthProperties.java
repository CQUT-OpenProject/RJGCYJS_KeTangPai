package com.xinke.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.auth")
public class AuthProperties {

    private int imageCaptchaLength = 4;
    private int imageCaptchaExpireMinutes = 5;
    private int tokenTtlHours = 24;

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

