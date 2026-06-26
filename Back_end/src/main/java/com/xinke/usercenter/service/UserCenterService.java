package com.xinke.usercenter.service;

import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.vo.FriendVO;
import com.xinke.usercenter.vo.MessageVO;
import com.xinke.usercenter.vo.NotificationVO;
import com.xinke.usercenter.vo.TodoVO;
import com.xinke.usercenter.vo.UnreadCountVO;
import java.util.List;

public interface UserCenterService {

    List<NotificationVO> notifications(String authorization);

    UnreadCountVO unreadCount(String authorization);

    List<TodoVO> todos(String authorization);

    List<MessageVO> messages(String authorization);

    List<FriendVO> friends(String authorization);

    SuccessVO feedback(String authorization, FeedbackRequest request);
}

