package com.xinke.auth.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.auth.dto.ChangePasswordRequest;
import com.xinke.auth.dto.ChangePhoneRequest;
import com.xinke.auth.dto.LoginRequest;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.ResetPasswordRequest;
import com.xinke.auth.dto.SendSmsRequest;
import com.xinke.auth.dto.UpdateProfileRequest;
import com.xinke.auth.service.impl.AuthServiceImpl;
import com.xinke.auth.vo.ImageCaptchaVO;
import com.xinke.auth.vo.LoginVO;
import com.xinke.auth.vo.SmsSendVO;
import com.xinke.common.vo.SuccessVO;
import com.xinke.auth.vo.UserVO;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    private final AuthServiceImpl authService;

    public AuthController(AuthServiceImpl authService) {
        this.authService = authService;
    }

    /** 用户登录并获取访问令牌。 */
    @PostMapping("/login")
    public LoginVO login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** 注册新的教师或学生账号。 */
    @PostMapping("/register")
    public SuccessVO register(@Valid @RequestBody RegisterRequest request) {
        return authService.register(request);
    }

    /** 发送短信验证码。 */
    @PostMapping("/sms/send")
    public SmsSendVO sendSms(@Valid @RequestBody SendSmsRequest request) {
        return authService.sendSms(request);
    }

    /** 生成图形验证码。 */
    @GetMapping("/captcha/image")
    public ImageCaptchaVO imageCaptcha() {
        return authService.generateImageCaptcha();
    }

    /** 当前登录用户退出登录。 */
    @PostMapping("/logout")
    @SaCheckLogin
    public SuccessVO logout(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return authService.logout(authorization);
    }

    /** 获取当前登录用户的个人资料。 */
    @GetMapping("/profile")
    @SaCheckLogin
    public UserVO getProfile(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return authService.getProfile(authorization);
    }

    /** 更新当前登录用户的基础资料。 */
    @PutMapping("/profile")
    @SaCheckLogin
    public UserVO updateProfile(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        return authService.updateProfile(authorization, request);
    }

    /** 更换当前登录用户的手机号。 */
    @PutMapping("/phone")
    @SaCheckLogin
    public UserVO changePhone(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody ChangePhoneRequest request
    ) {
        return authService.changePhone(authorization, request);
    }

    /** 解绑当前登录用户的手机号。 */
    @DeleteMapping("/phone")
    @SaCheckLogin
    public UserVO unbindPhone(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return authService.unbindPhone(authorization);
    }

    /** 修改当前登录用户的密码。 */
    @PutMapping("/password")
    @SaCheckLogin
    public SuccessVO changePassword(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody ChangePasswordRequest request
    ) {
        return authService.changePassword(authorization, request);
    }

    /** 通过验证码重置账号密码。 */
    @PostMapping("/password/reset")
    public SuccessVO resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        return authService.resetPassword(request);
    }
}

