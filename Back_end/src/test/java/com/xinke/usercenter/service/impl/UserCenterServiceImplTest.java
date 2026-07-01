package com.xinke.usercenter.service.impl;

import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.vo.SuccessVO;
import com.xinke.usercenter.dto.FeedbackRequest;
import com.xinke.usercenter.entity.Feedback;
import com.xinke.usercenter.mapper.FeedbackMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserCenterServiceImplTest {

    @Mock private AuthTokenService authTokenService;
    @Mock private UserMapper userMapper;
    @Mock private FeedbackMapper feedbackMapper;

    private UserCenterServiceImpl userCenterService;

    @BeforeEach
    void setUp() {
        userCenterService = new UserCenterServiceImpl(authTokenService, userMapper, feedbackMapper);
    }

    @Test
    void feedbackStoresContentWithOpenStatus() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("user-1", "student"));
        when(feedbackMapper.insert(any(Feedback.class))).thenReturn(1);

        SuccessVO result = userCenterService.feedback("Bearer token", new FeedbackRequest("界面加载太慢"));

        assertThat(result.success()).isTrue();
        ArgumentCaptor<Feedback> captor = ArgumentCaptor.forClass(Feedback.class);
        verify(feedbackMapper).insert(captor.capture());
        Feedback saved = captor.getValue();
        assertThat(saved.getUserId()).isEqualTo("user-1");
        assertThat(saved.getContent()).isEqualTo("界面加载太慢");
        assertThat(saved.getStatus()).isEqualTo("open");
        assertThat(saved.getId()).isNotBlank();
        assertThat(saved.getCreatedAt()).isNotNull();
    }

    @Test
    void feedbackUsesAuthenticatedUserId() {
        when(authTokenService.parseBearerToken("Bearer admin-token")).thenReturn(new AuthUser("admin-99", "teacher"));
        when(feedbackMapper.insert(any(Feedback.class))).thenReturn(1);

        userCenterService.feedback("Bearer admin-token", new FeedbackRequest("功能建议"));

        ArgumentCaptor<Feedback> captor = ArgumentCaptor.forClass(Feedback.class);
        verify(feedbackMapper).insert(captor.capture());
        assertThat(captor.getValue().getUserId()).isEqualTo("admin-99");
    }
}
