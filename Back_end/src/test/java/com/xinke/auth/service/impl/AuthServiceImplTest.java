package com.xinke.auth.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xinke.auth.dto.ChangePasswordRequest;
import com.xinke.auth.dto.ChangePhoneRequest;
import com.xinke.auth.dto.RegisterRequest;
import com.xinke.auth.dto.UpdateProfileRequest;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.PasswordUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserMapper userMapper;
    @Mock
    private AuthTokenService authTokenService;
    @Mock
    private ImageCaptchaServiceImpl imageCaptchaService;

    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        authService = new AuthServiceImpl(userMapper, authTokenService, imageCaptchaService);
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

    @Test
    void changePasswordRehashesWithCurrentAccount() {
        User user = user("u1", "teacher01", "13800138000");
        user.setPasswordHash(PasswordUtils.hash("teacher01", "old-password"));
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("u1", "teacher"));
        when(userMapper.selectById("u1")).thenReturn(user);

        authService.changePassword("Bearer token", changePasswordRequest("old-password", "new-password"));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userMapper).updateById(userCaptor.capture());
        assertThat(userCaptor.getValue().getPasswordHash()).isEqualTo(PasswordUtils.hash("teacher01", "new-password"));
    }

    @Test
    void unbindPhoneRejectsLoginPhone() {
        User user = user("u1", "13800138000", "13800138000");
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("u1", "student"));
        when(userMapper.selectById("u1")).thenReturn(user);

        assertThatThrownBy(() -> authService.unbindPhone("Bearer token"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("当前手机号为登录账号");
    }

    @Test
    void changePhoneUpdatesLoginAccountWhenPhoneIsAccount() {
        User user = user("u1", "13800138000", "13800138000");
        user.setPasswordHash(PasswordUtils.hash("13800138000", "current-password"));
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("u1", "student"));
        when(userMapper.selectById("u1")).thenReturn(user);
        when(userMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);

        authService.changePhone("Bearer token", changePhoneRequest("13900139000", "123456", "current-password"));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userMapper).updateById(userCaptor.capture());
        User savedUser = userCaptor.getValue();
        assertThat(savedUser.getAccount()).isEqualTo("13900139000");
        assertThat(savedUser.getPhone()).isEqualTo("13900139000");
        assertThat(savedUser.getPasswordHash()).isEqualTo(PasswordUtils.hash("13900139000", "current-password"));
    }

    @Test
    void updateProfileTrimsNameAndClearsBlankSchool() {
        User user = user("u1", "student01", "13800138000");
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("u1", "student"));
        when(userMapper.selectById("u1")).thenReturn(user);

        authService.updateProfile("Bearer token", updateProfileRequest("  李四  ", "   "));

        ArgumentCaptor<User> userCaptor = ArgumentCaptor.forClass(User.class);
        verify(userMapper).updateById(userCaptor.capture());
        User savedUser = userCaptor.getValue();
        assertThat(savedUser.getName()).isEqualTo("李四");
        assertThat(savedUser.getSchool()).isNull();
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

    private ChangePasswordRequest changePasswordRequest(String currentPassword, String newPassword) {
        ChangePasswordRequest request = new ChangePasswordRequest();
        request.setCurrentPassword(currentPassword);
        request.setNewPassword(newPassword);
        return request;
    }

    private ChangePhoneRequest changePhoneRequest(String phone, String captchaCode, String currentPassword) {
        ChangePhoneRequest request = new ChangePhoneRequest();
        request.setPhone(phone);
        request.setCaptchaId("captcha-id");
        request.setCaptchaCode(captchaCode);
        request.setCurrentPassword(currentPassword);
        return request;
    }

    private UpdateProfileRequest updateProfileRequest(String name, String school) {
        UpdateProfileRequest request = new UpdateProfileRequest();
        request.setName(name);
        request.setSchool(school);
        return request;
    }

    private User user(String id, String account, String phone) {
        User user = new User();
        user.setId(id);
        user.setAccount(account);
        user.setName("张三");
        user.setRole("student");
        user.setPhone(phone);
        user.setDeleted(0);
        return user;
    }
}
