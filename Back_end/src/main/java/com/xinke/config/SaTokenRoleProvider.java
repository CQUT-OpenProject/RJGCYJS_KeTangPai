package com.xinke.config;

import cn.dev33.satoken.stp.StpInterface;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import java.util.Collections;
import java.util.List;
import org.springframework.stereotype.Component;

@Component
public class SaTokenRoleProvider implements StpInterface {

    private final UserMapper userMapper;

    public SaTokenRoleProvider(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    @Override
    public List<String> getPermissionList(Object loginId, String loginType) {
        List<String> roles = getRoleList(loginId, loginType);
        if (roles.contains("teacher")) {
            return List.of("course:create", "course:manage", "classroom:manage", "analytics:view", "user:view");
        }
        if (roles.contains("student")) {
            return List.of("course:join", "course:view", "analytics:view", "user:view");
        }
        return Collections.emptyList();
    }

    @Override
    public List<String> getRoleList(Object loginId, String loginType) {
        if (loginId == null) {
            return Collections.emptyList();
        }
        User user = userMapper.selectById(String.valueOf(loginId));
        if (user == null || user.getDeleted() == 1 || user.getRole() == null) {
            return Collections.emptyList();
        }
        return List.of(user.getRole());
    }
}

