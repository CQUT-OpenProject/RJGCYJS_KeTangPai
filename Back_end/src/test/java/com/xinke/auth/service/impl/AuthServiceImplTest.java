package com.xinke.auth.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.SendSmsRequest;
import com.xinke.auth.entity.SmsCode;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.SmsCodeMapper;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.auth.service.ImageCaptchaService;
import com.xinke.auth.vo.SmsSendVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.config.AuthProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserMapper userMapper;
    @Mock
    private SmsCodeMapper smsCodeMapper;
    @Mock
    private AuthTokenService authTokenService;
    @Mock
    private ImageCaptchaService imageCaptchaService;

    private AuthProperties authProperties;
    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        authProperties = new AuthProperties();
        authProperties.setSmsCodeLength(6);
        authProperties.setSmsExpireMinutes(5);
        authProperties.setSmsRateLimitSeconds(60);
        authProperties.setSmsDebugEnabled(true);
        authService = new AuthServiceImpl(userMapper, smsCodeMapper, authTokenService, authProperties, imageCaptchaService);
    }

    @Test
    void sendSmsGeneratesNumericCode() {
        when(smsCodeMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(null);
        when(smsCodeMapper.insert(any(SmsCode.class))).thenReturn(1);

        SmsSendVO result = authService.sendSms(sendSmsRequest());

        ArgumentCaptor<SmsCode> smsCodeCaptor = ArgumentCaptor.forClass(SmsCode.class);
        verify(smsCodeMapper).insert(smsCodeCaptor.capture());
        SmsCode savedCode = smsCodeCaptor.getValue();
        assertThat(savedCode.getPhone()).isEqualTo("13800138000");
        assertThat(savedCode.getType()).isEqualTo("login");
        assertThat(savedCode.getCode()).matches("\\d{6}");
        assertThat(savedCode.getUsed()).isZero();
        assertThat(result.getExpireIn()).isEqualTo(300);
        assertThat(result.getDebugCode()).isEqualTo(savedCode.getCode());
        verify(smsCodeMapper).update(isNull(), any(UpdateWrapper.class));
    }

    @Test
    void sendSmsRejectsFrequentRequests() {
        SmsCode latestCode = new SmsCode();
        latestCode.setCreatedAt(DateTimeUtils.now());
        when(smsCodeMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(latestCode);

        assertThatThrownBy(() -> authService.sendSms(sendSmsRequest()))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("验证码发送过于频繁");
    }

    @Test
    void registerStoresEmailAccountAsEmailOnly() {
        when(userMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);
        when(userMapper.insert(any(User.class))).thenReturn(1);

        authService.register(registerRequest("student@example.com"));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userMapper).insert(userCaptor.capture());
        User savedUser = userCaptor.getValue();
        assertThat(savedUser.getAccount()).isEqualTo("student@example.com");
        assertThat(savedUser.getEmail()).isEqualTo("student@example.com");
        assertThat(savedUser.getPhone()).isNull();
    }

    @Test
    void registerStoresPhoneAccountAsPhoneOnly() {
        when(userMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);
        when(userMapper.insert(any(User.class))).thenReturn(1);

        authService.register(registerRequest("13800138000"));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userMapper).insert(userCaptor.capture());
        User savedUser = userCaptor.getValue();
        assertThat(savedUser.getAccount()).isEqualTo("13800138000");
        assertThat(savedUser.getPhone()).isEqualTo("13800138000");
        assertThat(savedUser.getEmail()).isNull();
    }

    private SendSmsRequest sendSmsRequest() {
        SendSmsRequest request = new SendSmsRequest();
        request.setPhone("13800138000");
        request.setType("login");
        return request;
    }

    private RegisterRequest registerRequest(String account) {
        RegisterRequest request = new RegisterRequest();
        request.setAccount(account);
        request.setPassword("password123");
        request.setRole("student");
        request.setName("张三");
        request.setSchool("新科大学");
        request.setCaptchaId("captcha-id");
        request.setCaptchaCode("ABCD");
        return request;
    }
}
