package com.xinke.auth.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.xinke.auth.dto.LoginRequest;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.ResetPasswordRequest;
import com.xinke.auth.dto.SendSmsRequest;
import com.xinke.auth.entity.SmsCode;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.SmsCodeMapper;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.auth.service.AuthService;
import com.xinke.auth.service.ImageCaptchaService;
import com.xinke.auth.vo.ImageCaptchaVO;
import com.xinke.auth.vo.LoginVO;
import com.xinke.auth.vo.SmsSendVO;
import com.xinke.auth.vo.SuccessVO;
import com.xinke.auth.vo.UserVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.util.IdUtils;
import com.xinke.common.util.PasswordUtils;
import com.xinke.common.util.VerificationCodeUtils;
import com.xinke.config.AuthProperties;
import java.time.LocalDateTime;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String ACTIVE_STATUS = "active";
    private static final String EMAIL_REGEXP = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
    private static final String PHONE_REGEXP = "^1[3-9]\\d{9}$";

    private final UserMapper userMapper;
    private final SmsCodeMapper smsCodeMapper;
    private final AuthTokenService authTokenService;
    private final AuthProperties authProperties;
    private final ImageCaptchaService imageCaptchaService;

    public AuthServiceImpl(
            UserMapper userMapper,
            SmsCodeMapper smsCodeMapper,
            AuthTokenService authTokenService,
            AuthProperties authProperties,
            ImageCaptchaService imageCaptchaService
    ) {
        this.userMapper = userMapper;
        this.smsCodeMapper = smsCodeMapper;
        this.authTokenService = authTokenService;
        this.authProperties = authProperties;
        this.imageCaptchaService = imageCaptchaService;
    }

    @Override
    public LoginVO login(LoginRequest request) {
        User user = switch (request.getLoginType()) {
            case "account" -> loginByAccount(request);
            case "sms" -> loginBySms(request);
            case "wechat" -> loginByWechat(request);
            default -> throw new BusinessException(ResponseCode.BAD_REQUEST, "不支持的登录方式");
        };
        String token = authTokenService.createToken(user.getId(), user.getRole());
        return new LoginVO(token, UserVO.from(user));
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public SuccessVO register(RegisterRequest request) {
        String account = request.getAccount().trim();
        ensureAccountAvailable(account);
        imageCaptchaService.verify(request.getCaptchaId(), request.getCaptchaCode());

        LocalDateTime now = DateTimeUtils.now();
        User user = new User();
        user.setId(IdUtils.uuid());
        user.setAccount(account);
        user.setPasswordHash(PasswordUtils.hash(account, request.getPassword()));
        user.setRole(request.getRole());
        user.setName(request.getName());
        user.setSchool(request.getSchool());
        if (isPhone(account)) {
            user.setPhone(account);
        } else if (isEmail(account)) {
            user.setEmail(account);
        }
        user.setStatus(ACTIVE_STATUS);
        user.setDeleted(0);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);
        userMapper.insert(user);
        return new SuccessVO(true);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public SmsSendVO sendSms(SendSmsRequest request) {
        LocalDateTime now = DateTimeUtils.now();
        String phone = request.getPhone().trim();
        String type = request.getType().trim();
        ensureSmsCanSend(phone, type, now);
        expirePreviousSmsCodes(phone, type);

        String code = VerificationCodeUtils.numericCode(authProperties.getSmsCodeLength());
        SmsCode smsCode = new SmsCode();
        smsCode.setId(IdUtils.uuid());
        smsCode.setPhone(phone);
        smsCode.setType(type);
        smsCode.setCode(code);
        smsCode.setUsed(0);
        smsCode.setExpireAt(now.plusMinutes(authProperties.getSmsExpireMinutes()));
        smsCode.setCreatedAt(now);
        smsCodeMapper.insert(smsCode);
        String debugCode = authProperties.isSmsDebugEnabled() ? code : null;
        return new SmsSendVO(authProperties.getSmsExpireMinutes() * 60, debugCode);
    }

    @Override
    public ImageCaptchaVO generateImageCaptcha() {
        return imageCaptchaService.generate();
    }

    @Override
    public SuccessVO logout(String authorization) {
        authTokenService.logout();
        return new SuccessVO(true);
    }

    @Override
    public UserVO getProfile(String authorization) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        User user = userMapper.selectById(authUser.getId());
        if (user == null || user.getDeleted() == 1) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "用户不存在");
        }
        return UserVO.from(user);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public SuccessVO resetPassword(ResetPasswordRequest request) {
        User user = findByAccountOrPhoneOrEmail(request.getAccount());
        if (user == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "用户不存在");
        }
        verifySmsCode(request.getAccount(), request.getCode(), "reset");
        user.setPasswordHash(PasswordUtils.hash(user.getAccount(), request.getNewPassword()));
        user.setUpdatedAt(DateTimeUtils.now());
        userMapper.updateById(user);
        return new SuccessVO(true);
    }

    private User loginByAccount(LoginRequest request) {
        if (!StringUtils.hasText(request.getAccount()) || !StringUtils.hasText(request.getPassword())) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "账号和密码不能为空");
        }
        imageCaptchaService.verify(request.getCaptchaId(), request.getCaptchaCode());
        User user = findByAccountOrPhoneOrEmail(request.getAccount());
        if (user == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "用户不存在");
        }
        if (!PasswordUtils.matches(user.getAccount(), request.getPassword(), user.getPasswordHash())) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED, "账号或密码错误");
        }
        return user;
    }

    private User loginBySms(LoginRequest request) {
        if (!StringUtils.hasText(request.getPhone()) || !StringUtils.hasText(request.getCode())) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "手机号和验证码不能为空");
        }
        verifySmsCode(request.getPhone(), request.getCode(), "login");
        User user = findByAccountOrPhoneOrEmail(request.getPhone());
        if (user == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "用户不存在");
        }
        return user;
    }

    private User loginByWechat(LoginRequest request) {
        String account = StringUtils.hasText(request.getAccount()) ? request.getAccount() : "wechat_guest";
        User user = findByAccountOrPhoneOrEmail(account);
        if (user != null) {
            return user;
        }
        throw new BusinessException(ResponseCode.NOT_FOUND, "第三方账号未绑定");
    }

    private User findByAccountOrPhoneOrEmail(String account) {
        String normalizedAccount = account == null ? "" : account.trim();
        if (!StringUtils.hasText(normalizedAccount)) {
            return null;
        }
        return userMapper.selectOne(new LambdaQueryWrapper<User>()
                .eq(User::getDeleted, 0)
                .and(wrapper -> wrapper.eq(User::getAccount, normalizedAccount)
                        .or().eq(User::getPhone, normalizedAccount)
                        .or().eq(User::getEmail, normalizedAccount))
                .last("LIMIT 1"));
    }

    private void ensureAccountAvailable(String account) {
        Long count = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .eq(User::getDeleted, 0)
                .and(wrapper -> wrapper.eq(User::getAccount, account)
                        .or().eq(User::getPhone, account)
                        .or().eq(User::getEmail, account)));
        if (count != null && count > 0) {
            throw new BusinessException(ResponseCode.CONFLICT, "账号、手机号或邮箱已存在");
        }
    }

    private boolean isPhone(String account) {
        return account != null && account.matches(PHONE_REGEXP);
    }

    private boolean isEmail(String account) {
        return account != null && account.matches(EMAIL_REGEXP);
    }

    private void verifySmsCode(String phone, String code, String type) {
        String normalizedPhone = phone == null ? "" : phone.trim();
        String normalizedCode = code == null ? "" : code.trim();
        SmsCode smsCode = smsCodeMapper.selectOne(new LambdaQueryWrapper<SmsCode>()
                .eq(SmsCode::getPhone, normalizedPhone)
                .eq(SmsCode::getType, type)
                .eq(SmsCode::getCode, normalizedCode)
                .eq(SmsCode::getUsed, 0)
                .gt(SmsCode::getExpireAt, DateTimeUtils.now())
                .orderByDesc(SmsCode::getCreatedAt)
                .last("LIMIT 1"));
        if (smsCode == null) {
            throw new BusinessException(ResponseCode.VALIDATION_FAILED, "验证码错误或已过期");
        }
        smsCode.setUsed(1);
        smsCodeMapper.updateById(smsCode);
    }

    private void ensureSmsCanSend(String phone, String type, LocalDateTime now) {
        int rateLimitSeconds = authProperties.getSmsRateLimitSeconds();
        if (rateLimitSeconds <= 0) {
            return;
        }
        SmsCode latestSmsCode = smsCodeMapper.selectOne(new LambdaQueryWrapper<SmsCode>()
                .eq(SmsCode::getPhone, phone)
                .eq(SmsCode::getType, type)
                .orderByDesc(SmsCode::getCreatedAt)
                .last("LIMIT 1"));
        if (latestSmsCode == null || latestSmsCode.getCreatedAt() == null) {
            return;
        }
        LocalDateTime nextAvailableAt = latestSmsCode.getCreatedAt().plusSeconds(rateLimitSeconds);
        if (nextAvailableAt.isAfter(now)) {
            long waitSeconds = java.time.Duration.between(now, nextAvailableAt).toSeconds();
            throw new BusinessException(ResponseCode.TOO_MANY_REQUESTS, "验证码发送过于频繁，请" + waitSeconds + "秒后再试");
        }
    }

    private void expirePreviousSmsCodes(String phone, String type) {
        smsCodeMapper.update(null, new UpdateWrapper<SmsCode>()
                .eq("phone", phone)
                .eq("type", type)
                .eq("used", 0)
                .set("used", 1));
    }
}

