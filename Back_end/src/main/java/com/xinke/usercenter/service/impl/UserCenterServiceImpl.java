package com.xinke.usercenter.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.entity.Feedback;
import com.xinke.usercenter.mapper.FeedbackMapper;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserCenterServiceImpl {

    private final AuthTokenService authTokenService;
    private final UserMapper userMapper;
    private final FeedbackMapper feedbackMapper;

    public UserCenterServiceImpl(
            AuthTokenService authTokenService,
            UserMapper userMapper,
            FeedbackMapper feedbackMapper
    ) {
        this.authTokenService = authTokenService;
        this.userMapper = userMapper;
        this.feedbackMapper = feedbackMapper;
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO feedback(String authorization, FeedbackRequest request) {
        String userId = currentUserId(authorization);
        LocalDateTime now = DateTimeUtils.now();
        Feedback feedback = new Feedback();
        feedback.id = UUID.randomUUID().toString();
        feedback.userId = userId;
        feedback.content = request.content();
        feedback.status = "open";
        feedback.createdAt = now;
        feedback.updatedAt = now;
        feedbackMapper.insert(feedback);
        return new SuccessVO(true);
    }

    private String currentUserId(String authorization) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return authUser.getId();
    }
}

