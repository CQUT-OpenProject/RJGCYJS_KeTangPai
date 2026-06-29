package com.xinke.auth.vo;

import lombok.Data;

@Data
public class ImageCaptchaVO {

    private String captchaId;
    private String imageBase64;
    private int expireIn;

    public ImageCaptchaVO(String captchaId, String imageBase64, int expireIn) {
        this.captchaId = captchaId;
        this.imageBase64 = imageBase64;
        this.expireIn = expireIn;
    }
}
