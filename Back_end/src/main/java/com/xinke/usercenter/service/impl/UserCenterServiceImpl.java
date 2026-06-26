package com.xinke.usercenter.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.util.IdUtils;
import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.entity.Feedback;
import com.xinke.usercenter.entity.Friendship;
import com.xinke.usercenter.entity.Notification;
import com.xinke.usercenter.entity.Todo;
import com.xinke.usercenter.entity.UserMessage;
import com.xinke.usercenter.mapper.FeedbackMapper;
import com.xinke.usercenter.mapper.FriendshipMapper;
import com.xinke.usercenter.mapper.NotificationMapper;
import com.xinke.usercenter.mapper.TodoMapper;
import com.xinke.usercenter.mapper.UserMessageMapper;
import com.xinke.usercenter.service.UserCenterService;
import com.xinke.usercenter.vo.FriendVO;
import com.xinke.usercenter.vo.MessageVO;
import com.xinke.usercenter.vo.NotificationVO;
import com.xinke.usercenter.vo.TodoVO;
import com.xinke.usercenter.vo.UnreadCountVO;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserCenterServiceImpl implements UserCenterService {

    private final AuthTokenService authTokenService;
    private final UserMapper userMapper;
    private final NotificationMapper notificationMapper;
    private final TodoMapper todoMapper;
    private final UserMessageMapper messageMapper;
    private final FriendshipMapper friendshipMapper;
    private final FeedbackMapper feedbackMapper;

    public UserCenterServiceImpl(
            AuthTokenService authTokenService,
            UserMapper userMapper,
            NotificationMapper notificationMapper,
            TodoMapper todoMapper,
            UserMessageMapper messageMapper,
            FriendshipMapper friendshipMapper,
            FeedbackMapper feedbackMapper
    ) {
        this.authTokenService = authTokenService;
        this.userMapper = userMapper;
        this.notificationMapper = notificationMapper;
        this.todoMapper = todoMapper;
        this.messageMapper = messageMapper;
        this.friendshipMapper = friendshipMapper;
        this.feedbackMapper = feedbackMapper;
    }

    @Override
    public List<NotificationVO> notifications(String authorization) {
        String userId = currentUserId(authorization);
        return notificationMapper.selectList(new QueryWrapper<Notification>()
                        .eq("user_id", userId)
                        .orderByDesc("created_at"))
                .stream()
                .map(item -> new NotificationVO(item.id, item.title, item.content, item.type, item.readFlag != null && item.readFlag == 1, item.createdAt))
                .toList();
    }

    @Override
    public UnreadCountVO unreadCount(String authorization) {
        String userId = currentUserId(authorization);
        Long count = notificationMapper.selectCount(new QueryWrapper<Notification>()
                .eq("user_id", userId)
                .eq("read_flag", 0));
        return new UnreadCountVO(count == null ? 0 : count);
    }

    @Override
    public List<TodoVO> todos(String authorization) {
        String userId = currentUserId(authorization);
        return todoMapper.selectList(new QueryWrapper<Todo>()
                        .eq("user_id", userId)
                        .orderByAsc("deadline"))
                .stream()
                .map(item -> new TodoVO(item.id, item.title, item.type, item.deadline, item.status))
                .toList();
    }

    @Override
    public List<MessageVO> messages(String authorization) {
        String userId = currentUserId(authorization);
        return messageMapper.selectList(new QueryWrapper<UserMessage>()
                        .eq("receiver_id", userId)
                        .orderByDesc("created_at"))
                .stream()
                .map(item -> {
                    User sender = userMapper.selectById(item.senderId);
                    String senderName = sender == null ? "" : sender.getName();
                    String senderAvatar = sender == null ? null : sender.getAvatar();
                    return new MessageVO(item.id, senderName, senderAvatar, item.content, item.readFlag != null && item.readFlag == 1, item.createdAt);
                })
                .toList();
    }

    @Override
    public List<FriendVO> friends(String authorization) {
        String userId = currentUserId(authorization);
        return friendshipMapper.selectList(new QueryWrapper<Friendship>()
                        .eq("user_id", userId)
                        .eq("status", "active")
                        .orderByDesc("updated_at"))
                .stream()
                .map(item -> {
                    User friend = userMapper.selectById(item.friendId);
                    String name = friend == null ? "" : friend.getName();
                    String avatar = friend == null ? null : friend.getAvatar();
                    return new FriendVO(item.friendId, name, avatar, true);
                })
                .toList();
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public SuccessVO feedback(String authorization, FeedbackRequest request) {
        String userId = currentUserId(authorization);
        LocalDateTime now = DateTimeUtils.now();
        Feedback feedback = new Feedback();
        feedback.id = IdUtils.uuid();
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

