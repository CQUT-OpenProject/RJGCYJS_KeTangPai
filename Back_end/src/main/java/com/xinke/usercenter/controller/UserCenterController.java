package com.xinke.usercenter.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.service.impl.UserCenterServiceImpl;
import com.xinke.usercenter.vo.FriendVO;
import com.xinke.usercenter.vo.MessageVO;
import com.xinke.usercenter.vo.NotificationVO;
import com.xinke.usercenter.vo.TodoVO;
import com.xinke.usercenter.vo.UnreadCountVO;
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

    /** 查询当前用户的通知列表。 */
    @GetMapping("/notifications")
    @SaCheckLogin
    public List<NotificationVO> notifications(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.notifications(authorization);
    }

    /** 查询当前用户的未读通知数量。 */
    @GetMapping("/notifications/unread-count")
    @SaCheckLogin
    public UnreadCountVO unreadCount(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.unreadCount(authorization);
    }

    /** 查询当前用户的待办事项列表。 */
    @GetMapping("/todos")
    @SaCheckLogin
    public List<TodoVO> todos(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.todos(authorization);
    }

    /** 查询当前用户的消息列表。 */
    @GetMapping("/messages")
    @SaCheckLogin
    public List<MessageVO> messages(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.messages(authorization);
    }

    /** 查询当前用户的好友列表。 */
    @GetMapping("/friends")
    @SaCheckLogin
    public List<FriendVO> friends(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.friends(authorization);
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

