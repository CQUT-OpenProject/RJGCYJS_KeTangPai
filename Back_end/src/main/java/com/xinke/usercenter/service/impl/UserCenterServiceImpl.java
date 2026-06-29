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
import com.xinke.usercenter.entity.Notification;
import com.xinke.usercenter.mapper.FeedbackMapper;
import com.xinke.usercenter.mapper.NotificationMapper;
import com.xinke.usercenter.vo.NotificationVO;
import com.xinke.usercenter.vo.UnreadCountVO;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserCenterServiceImpl {

    private final AuthTokenService authTokenService;
    private final UserMapper userMapper;
    private final NotificationMapper notificationMapper;
    private final FeedbackMapper feedbackMapper;

    public UserCenterServiceImpl(
            AuthTokenService authTokenService,
            UserMapper userMapper,
            NotificationMapper notificationMapper,
            FeedbackMapper feedbackMapper
    ) {
        this.authTokenService = authTokenService;
        this.userMapper = userMapper;
        this.notificationMapper = notificationMapper;
        this.feedbackMapper = feedbackMapper;
    }

    public List<NotificationVO> notifications(String authorization) {
        String userId = currentUserId(authorization);
        return notificationMapper.selectList(new QueryWrapper<Notification>()
                        .eq("user_id", userId)
                        .orderByDesc("created_at"))
                .stream()
                .map(item -> new NotificationVO(item.id, item.title, item.content, item.type, item.readFlag != null && item.readFlag == 1, item.createdAt))
                .toList();
    }

    public UnreadCountVO unreadCount(String authorization) {
        String userId = currentUserId(authorization);
        Long count = notificationMapper.selectCount(new QueryWrapper<Notification>()
                .eq("user_id", userId)
                .eq("read_flag", 0));
        return new UnreadCountVO(count == null ? 0 : count);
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

