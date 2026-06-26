package com.xinke.auth.vo;

public class ImageCaptchaVO {

    private String captchaId;
    private String imageBase64;
    private int expireIn;

    public ImageCaptchaVO(String captchaId, String imageBase64, int expireIn) {
        this.captchaId = captchaId;
        this.imageBase64 = imageBase64;
        this.expireIn = expireIn;
    }

    public String getCaptchaId() {
        return captchaId;
    }

    public void setCaptchaId(String captchaId) {
        this.captchaId = captchaId;
    }

    public String getImageBase64() {
        return imageBase64;
    }

    public void setImageBase64(String imageBase64) {
        this.imageBase64 = imageBase64;
    }

    public int getExpireIn() {
        return expireIn;
    }

    public void setExpireIn(int expireIn) {
        this.expireIn = expireIn;
    }
}
