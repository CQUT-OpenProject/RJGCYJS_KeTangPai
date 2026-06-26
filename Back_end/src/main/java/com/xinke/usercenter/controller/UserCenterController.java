package com.xinke.usercenter.controller;

import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.service.UserCenterService;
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

    private final UserCenterService userCenterService;

    public UserCenterController(UserCenterService userCenterService) {
        this.userCenterService = userCenterService;
    }

    @GetMapping("/notifications")
    public List<NotificationVO> notifications(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.notifications(authorization);
    }

    @GetMapping("/notifications/unread-count")
    public UnreadCountVO unreadCount(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.unreadCount(authorization);
    }

    @GetMapping("/todos")
    public List<TodoVO> todos(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.todos(authorization);
    }

    @GetMapping("/messages")
    public List<MessageVO> messages(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.messages(authorization);
    }

    @GetMapping("/friends")
    public List<FriendVO> friends(@RequestHeader(value = "Authorization", required = false) String authorization) {
        return userCenterService.friends(authorization);
    }

    @PostMapping("/feedback")
    public SuccessVO feedback(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody FeedbackRequest request
    ) {
        return userCenterService.feedback(authorization, request);
    }
}

