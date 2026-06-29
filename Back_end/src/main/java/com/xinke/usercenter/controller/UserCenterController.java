package com.xinke.usercenter.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.service.impl.UserCenterServiceImpl;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/user")
public class UserCenterController {

    private final UserCenterServiceImpl userCenterService;

    public UserCenterController(UserCenterServiceImpl userCenterService) {
        this.userCenterService = userCenterService;
    }

    /** 提交当前用户的反馈内容。 */
    @PostMapping("/feedback")
    @SaCheckLogin
    public SuccessVO feedback(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody FeedbackRequest request
    ) {
        return userCenterService.feedback(authorization, request);
    }
}

