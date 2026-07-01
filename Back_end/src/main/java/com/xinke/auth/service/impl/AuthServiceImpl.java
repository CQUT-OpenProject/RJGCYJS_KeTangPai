package com.xinke.auth.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xinke.auth.dto.LoginRequest;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.ResetPasswordRequest;
import com.xinke.auth.dto.ChangePasswordRequest;
import com.xinke.auth.dto.ChangePhoneRequest;
import com.xinke.auth.dto.UpdateProfileRequest;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.auth.vo.ImageCaptchaVO;
import com.xinke.auth.vo.LoginVO;
import com.xinke.common.vo.SuccessVO;
import com.xinke.auth.vo.UserVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.util.PasswordUtils;
import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class AuthServiceImpl {

    private static final String ACTIVE_STATUS = "active";
    private static final String EMAIL_REGEXP = "^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$";
    private static final String PHONE_REGEXP = "^1[3-9]\\d{9}$";

    private final UserMapper userMapper;
    private final AuthTokenService authTokenService;
    private final ImageCaptchaServiceImpl imageCaptchaService;

    public AuthServiceImpl(
            UserMapper userMapper,
            AuthTokenService authTokenService,
            ImageCaptchaServiceImpl imageCaptchaService
    ) {
        this.userMapper = userMapper;
        this.authTokenService = authTokenService;
        this.imageCaptchaService = imageCaptchaService;
    }

    /**
     * 登录服务
     */
    public LoginVO login(LoginRequest request) {
        User user = switch (request.getLoginType()) {
            case "account" -> loginByAccount(request);
            default -> throw new BusinessException(ResponseCode.BAD_REQUEST, "不支持的登录方式");
        };
        String token = authTokenService.createToken(user.getId(), user.getRole());
        return new LoginVO(token, UserVO.from(user));
    }

    /**
     * 用户注册
     */
    public SuccessVO register(RegisterRequest request) {
        String account = request.getAccount().trim();
        ensureAccountAvailable(account);
        imageCaptchaService.verify(request.getCaptchaId(), request.getCaptchaCode()); // 验证图形验证码

        LocalDateTime now = DateTimeUtils.now();

        User user = new User();
        user.setId(UUID.randomUUID().toString()); // 没有做UUID的去重，但已经不重要了......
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

    public ImageCaptchaVO generateImageCaptcha() {
        return imageCaptchaService.generate();
    }

    /**
     * 当前用户登出
     */
    public SuccessVO logout(String authorization) {
        authTokenService.logout();
        return new SuccessVO(true);
    }

    /**
     * 获取用户个人资料
     */
    public UserVO getProfile(String authorization) {
        User user = getCurrentActiveUser(authorization);
        return UserVO.from(user);
    }

    /**
     * 更新用户个人资料
     */
    @Transactional(rollbackFor = Exception.class)
    public UserVO updateProfile(String authorization, UpdateProfileRequest request) {
        User user = getCurrentActiveUser(authorization);
        user.setName(request.getName().trim());
        user.setSchool(trimToNull(request.getSchool()));
        user.setAvatar(trimToNull(request.getAvatar()));
        user.setUpdatedAt(DateTimeUtils.now());
        userMapper.updateById(user);
        return UserVO.from(user);
    }

    /**
     * 更换手机号
     */
    @Transactional(rollbackFor = Exception.class)
    public UserVO changePhone(String authorization, ChangePhoneRequest request) {
        User user = getCurrentActiveUser(authorization);
        imageCaptchaService.verify(request.getCaptchaId(), request.getCaptchaCode()); // 验证图形验证码
        String newPhone = request.getPhone().trim();
        String oldPhone = trimToEmpty(user.getPhone());
        if (newPhone.equals(oldPhone)) {
            return UserVO.from(user);
        }
        ensurePhoneAvailable(newPhone, user.getId());

        if (isPhoneLoginAccount(user)) {
            String currentPassword = trimToEmpty(request.getCurrentPassword());
            if (!StringUtils.hasText(currentPassword)) {
                throw new BusinessException(ResponseCode.BAD_REQUEST, "当前账号以手机号登录，请输入当前密码");
            }
            verifyCurrentPassword(user, currentPassword);
            user.setAccount(newPhone);
            user.setPasswordHash(PasswordUtils.hash(newPhone, currentPassword));
        }

        user.setPhone(newPhone);
        user.setUpdatedAt(DateTimeUtils.now());
        userMapper.updateById(user);
        return UserVO.from(user);
    }

    /**
     * 解绑手机号
     */
    @Transactional(rollbackFor = Exception.class)
    public UserVO unbindPhone(String authorization) {
        User user = getCurrentActiveUser(authorization);
        String phone = trimToEmpty(user.getPhone());
        if (!StringUtils.hasText(phone)) {
            return UserVO.from(user);
        }
        if (phone.equals(trimToEmpty(user.getAccount()))) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "当前手机号为登录账号，请先更换手机号");
        }

        user.setPhone(null);
        user.setUpdatedAt(DateTimeUtils.now());
        userMapper.updateById(user);
        return UserVO.from(user);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO changePassword(String authorization, ChangePasswordRequest request) {
        User user = getCurrentActiveUser(authorization);
        verifyCurrentPassword(user, request.getCurrentPassword());
        String newPassword = request.getNewPassword().trim();
        if (newPassword.equals(request.getCurrentPassword())) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "新密码不能与当前密码相同");
        }
        user.setPasswordHash(PasswordUtils.hash(user.getAccount(), newPassword));
        user.setUpdatedAt(DateTimeUtils.now());
        userMapper.updateById(user);
        return new SuccessVO(true);
    }

    /**
     * 重置密码
     */
    @Transactional(rollbackFor = Exception.class)
    public SuccessVO resetPassword(ResetPasswordRequest request) {
        User user = findByAccountOrPhoneOrEmail(request.getAccount());
        if (user == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "用户不存在");
        }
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

    /**
     * 获取当前用户数据
     */
    private User getCurrentActiveUser(String authorization) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        User user = userMapper.selectById(authUser.getId());
        if (user == null || Integer.valueOf(1).equals(user.getDeleted())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "用户不存在");
        }
        return user;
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
        // 先看数据库中是否已经有相关账号
        Long count = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .eq(User::getDeleted, 0)
                .and(wrapper -> wrapper.eq(User::getAccount, account)
                        .or().eq(User::getPhone, account)
                        .or().eq(User::getEmail, account)));
        if (count != null && count > 0) {
            throw new BusinessException(ResponseCode.CONFLICT, "账号、手机号或邮箱已存在");
        }
    }

    private void ensurePhoneAvailable(String phone, String currentUserId) {
        Long count = userMapper.selectCount(new LambdaQueryWrapper<User>()
                .eq(User::getDeleted, 0)
                .ne(User::getId, currentUserId)
                .and(wrapper -> wrapper.eq(User::getAccount, phone)
                        .or().eq(User::getPhone, phone)
                        .or().eq(User::getEmail, phone)));
        if (count != null && count > 0) {
            throw new BusinessException(ResponseCode.CONFLICT, "手机号已被使用");
        }
    }

    private void verifyCurrentPassword(User user, String currentPassword) {
        if (!PasswordUtils.matches(user.getAccount(), currentPassword, user.getPasswordHash())) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED, "当前密码错误");
        }
    }

    /**
     * 验证是不是手机号登录的账号
     * @param user
     * @return
     */
    private boolean isPhoneLoginAccount(User user) {
        String account = trimToEmpty(user.getAccount());
        if (!isPhone(account)) {
            return false;
        }
        String phone = trimToEmpty(user.getPhone());
        return !StringUtils.hasText(phone) || account.equals(phone);
    }

    private boolean isPhone(String account) {
        return account != null && account.matches(PHONE_REGEXP);
    }

    private boolean isEmail(String account) {
        return account != null && account.matches(EMAIL_REGEXP);
    }

    private String trimToNull(String value) {
        String trimmed = trimToEmpty(value);
        return StringUtils.hasText(trimmed) ? trimmed : null;
    }

    private String trimToEmpty(String value) {
        return value == null ? "" : value.trim();
    }
}

