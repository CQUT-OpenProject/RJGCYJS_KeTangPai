package com.xinke.auth.service.impl;

import com.xinke.auth.vo.ImageCaptchaVO;
import com.xinke.common.exception.BusinessException;
import com.xinke.config.AuthProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ImageCaptchaServiceImplTest {

    private ImageCaptchaServiceImpl imageCaptchaService;

    @BeforeEach
    void setUp() {
        AuthProperties authProperties = new AuthProperties();
        authProperties.setImageCaptchaLength(4);
        authProperties.setImageCaptchaExpireMinutes(5);
        imageCaptchaService = new ImageCaptchaServiceImpl(authProperties);
    }

    @Test
    void generateReturnsPngBase64Image() {
        ImageCaptchaVO captcha = imageCaptchaService.generate();

        assertThat(captcha.getCaptchaId()).isNotBlank();
        assertThat(captcha.getImageBase64()).startsWith("data:image/png;base64,");
        assertThat(captcha.getExpireIn()).isEqualTo(300);
    }

    @Test
    void verifyRejectsBlankCaptcha() {
        assertThatThrownBy(() -> imageCaptchaService.verify("", ""))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("图形验证码不能为空");
    }

    @Test
    void verifyRejectsWrongCaptchaCode() {
        ImageCaptchaVO captcha = imageCaptchaService.generate();

        assertThatThrownBy(() -> imageCaptchaService.verify(captcha.getCaptchaId(), "WRONG"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("图形验证码错误");
    }
}
