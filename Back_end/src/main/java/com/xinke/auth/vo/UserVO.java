package com.xinke.auth.vo;

import com.xinke.auth.entity.User;
import lombok.Data;

@Data
public class UserVO {

    private String id;
    private String account;
    private String name;
    private String role;
    private String avatar;
    private String school;
    private String phone;
    private String email;

    public static UserVO from(User user) {
        UserVO vo = new UserVO();
        vo.setId(user.getId());
        vo.setAccount(user.getAccount());
        vo.setName(user.getName());
        vo.setRole(user.getRole());
        vo.setAvatar(user.getAvatar());
        vo.setSchool(user.getSchool());
        vo.setPhone(user.getPhone());
        vo.setEmail(user.getEmail());
        return vo;
    }
}

