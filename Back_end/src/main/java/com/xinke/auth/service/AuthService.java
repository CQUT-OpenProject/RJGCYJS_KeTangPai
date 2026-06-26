package com.xinke.auth.service;

import com.xinke.auth.dto.LoginRequest;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.ResetPasswordRequest;
import com.xinke.auth.dto.SendSmsRequest;
import com.xinke.auth.vo.ImageCaptchaVO;
import com.xinke.auth.vo.LoginVO;
import com.xinke.auth.vo.SmsSendVO;
import com.xinke.auth.vo.SuccessVO;
import com.xinke.auth.vo.UserVO;

public interface AuthService {

    LoginVO login(LoginRequest request);

    SuccessVO register(RegisterRequest request);

    SmsSendVO sendSms(SendSmsRequest request);

    ImageCaptchaVO generateImageCaptcha();

    SuccessVO logout(String authorization);

    UserVO getProfile(String authorization);

    SuccessVO resetPassword(ResetPasswordRequest request);
}

