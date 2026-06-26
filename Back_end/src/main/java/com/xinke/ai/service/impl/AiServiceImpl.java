package com.xinke.ai.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xinke.ai.dto.AiChatRequest;
import com.xinke.ai.entity.AiConversation;
import com.xinke.ai.entity.AiMessage;
import com.xinke.ai.mapper.AiConversationMapper;
import com.xinke.ai.mapper.AiMessageMapper;
import com.xinke.ai.service.AiService;
import com.xinke.ai.vo.AiChatVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.util.IdUtils;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class AiServiceImpl implements AiService {

    private final AiConversationMapper conversationMapper;
    private final AiMessageMapper messageMapper;
    private final AuthTokenService authTokenService;
    private final ObjectMapper objectMapper;

    public AiServiceImpl(
            AiConversationMapper conversationMapper,
            AiMessageMapper messageMapper,
            AuthTokenService authTokenService,
            ObjectMapper objectMapper
    ) {
        this.conversationMapper = conversationMapper;
        this.messageMapper = messageMapper;
        this.authTokenService = authTokenService;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public AiChatVO chat(String authorization, AiChatRequest request) {
        LocalDateTime now = DateTimeUtils.now();
        String userId = resolveOptionalUserId(authorization);
        List<String> suggestions = buildSuggestions(request);
        String reply = buildReply(request);

        AiConversation conversation = new AiConversation();
        conversation.setId(IdUtils.uuid());
        conversation.setUserId(userId);
        conversation.setPageType(request.pageType());
        conversation.setTitle(shortTitle(request.message()));
        conversation.setContextJson(toJson(request.pageData()));
        conversation.setStatus("active");
        conversation.setDeleted(0);
        conversation.setCreatedAt(now);
        conversation.setUpdatedAt(now);
        conversationMapper.insert(conversation);

        messageMapper.insert(newMessage(conversation.getId(), "user", request.message(), toJson(request.pageData()), null, now));
        messageMapper.insert(newMessage(conversation.getId(), "assistant", reply, null, toJson(suggestions), now));
        return new AiChatVO(reply, suggestions);
    }

    private String resolveOptionalUserId(String authorization) {
        if (!StringUtils.hasText(authorization)) {
            return null;
        }
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return authUser.getId();
    }

    private String buildReply(AiChatRequest request) {
        String pageName = switch (request.pageType()) {
            case "teacher-dashboard" -> "教师主页";
            case "student-dashboard" -> "学生主页";
            case "teacher-course-detail" -> "教师课程详情页";
            case "student-course-detail" -> "学生课程详情页";
            default -> "当前页面";
        };
        String courseName = value(request.pageData(), "courseName");
        String activeTab = value(request.pageData(), "activeTab");
        StringBuilder builder = new StringBuilder();
        builder.append("已收到你在").append(pageName).append("发起的请求：").append(request.message()).append("。");
        if (StringUtils.hasText(courseName)) {
            builder.append("当前课程为“").append(courseName).append("”。");
        }
        if (StringUtils.hasText(activeTab)) {
            builder.append("当前页面标签为“").append(activeTab).append("”。");
        }
        builder.append("我会优先基于页面上下文给出教学操作建议；如需接入真实大模型，可在当前 AiService 实现中替换回复生成逻辑。");
        return builder.toString();
    }

    private List<String> buildSuggestions(AiChatRequest request) {
        String message = request.message();
        if (message.contains("批改")) {
            return List.of("汇总待批改作业", "生成批改标准", "输出反馈模板");
        }
        if (message.contains("学情") || message.contains("全班")) {
            return List.of("查看薄弱知识点", "生成分层练习", "导出班级分析");
        }
        return List.of("生成教学建议", "整理课堂任务", "查看相关数据");
    }

    private AiMessage newMessage(
            String conversationId,
            String role,
            String content,
            String pageDataJson,
            String suggestionsJson,
            LocalDateTime now
    ) {
        AiMessage message = new AiMessage();
        message.setId(IdUtils.uuid());
        message.setConversationId(conversationId);
        message.setRole(role);
        message.setContent(content);
        message.setPageDataJson(pageDataJson);
        message.setSuggestionsJson(suggestionsJson);
        message.setTokenCount(content.length());
        message.setCreatedAt(now);
        return message;
    }

    private String toJson(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException exception) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "JSON序列化失败");
        }
    }

    private String shortTitle(String message) {
        return message.length() <= 40 ? message : message.substring(0, 40);
    }

    private String value(Map<String, Object> data, String key) {
        Object value = data.get(key);
        return value == null ? "" : String.valueOf(value);
    }
}

