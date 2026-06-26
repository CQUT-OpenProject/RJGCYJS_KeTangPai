package com.xinke.auth.service;

import com.xinke.auth.vo.ImageCaptchaVO;

public interface ImageCaptchaService {

    ImageCaptchaVO generate();

    void verify(String captchaId, String captchaCode);
}
