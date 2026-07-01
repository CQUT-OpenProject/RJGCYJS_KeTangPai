package com.xinke.ai.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xinke.ai.client.DeepSeekClient;
import com.xinke.ai.dto.AiChatRequest;
import com.xinke.ai.dto.AiHistoryMessage;
import com.xinke.ai.entity.AiConversation;
import com.xinke.ai.entity.AiMessage;
import com.xinke.ai.mapper.AiConversationMapper;
import com.xinke.ai.mapper.AiMessageMapper;
import com.xinke.ai.vo.AiChatVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.UUID;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class AiServiceImpl {

    private static final Logger log = LoggerFactory.getLogger(AiServiceImpl.class);

    private final AiConversationMapper conversationMapper;
    private final AiMessageMapper messageMapper;
    private final AuthTokenService authTokenService;
    private final ObjectMapper objectMapper;
    private final DeepSeekClient deepSeekClient;

    public AiServiceImpl(
            AiConversationMapper conversationMapper,
            AiMessageMapper messageMapper,
            AuthTokenService authTokenService,
            ObjectMapper objectMapper,
            DeepSeekClient deepSeekClient
    ) {
        this.conversationMapper = conversationMapper;
        this.messageMapper = messageMapper;
        this.authTokenService = authTokenService;
        this.objectMapper = objectMapper;
        this.deepSeekClient = deepSeekClient;
    }

    @Transactional(rollbackFor = Exception.class)
    public AiChatVO chat(String authorization, AiChatRequest request) {
        LocalDateTime now = DateTimeUtils.now();
        String userId = resolveOptionalUserId(authorization);

        /* 构建系统提示词（含页面上下文） */
        String systemPrompt = buildSystemPrompt(request);

        /* 确定用户消息：优先使用用户输入，否则使用模块默认提示词 */
        String userMessage = StringUtils.hasText(request.message())
                ? request.message()
                : defaultPromptForModule(request.module());

        /* 构建历史消息 */
        List<Map<String, String>> historyMessages = buildHistoryMessages(request.history());

        /* 调用 DeepSeek 生成回复 */
        String reply = deepSeekClient.chat(systemPrompt, historyMessages, userMessage);
        if (reply == null || reply.isBlank()) {
            log.warn("DeepSeek call failed for module={}", request.module());
            reply = "AI 助手暂时不可用，请稍后再试。";
        }

        /* 保存对话记录 */
        AiConversation conversation = new AiConversation();
        conversation.setId(UUID.randomUUID().toString());
        conversation.setUserId(userId);
        conversation.setPageType(request.pageType());
        conversation.setTitle(shortTitle(userMessage));
        conversation.setContextJson(toJson(Map.of(
                "pageData", request.pageData(),
                "module", request.module()
        )));
        conversation.setStatus("active");
        conversation.setDeleted(0);
        conversation.setCreatedAt(now);
        conversation.setUpdatedAt(now);
        conversationMapper.insert(conversation);

        messageMapper.insert(newMessage(conversation.getId(), "user", userMessage, toJson(request.pageData()), now));
        messageMapper.insert(newMessage(conversation.getId(), "assistant", reply, null, now));

        return new AiChatVO(reply);
    }

    private String resolveOptionalUserId(String authorization) {
        if (!StringUtils.hasText(authorization)) {
            return null;
        }
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return authUser.getId();
    }

    /**
     * 构建发送给 DeepSeek 的系统提示词，包含模块任务描述和页面完整内容。
     */
    private String buildSystemPrompt(AiChatRequest request) {
        StringBuilder sb = new StringBuilder();
        sb.append("你是一个智慧教学平台的 AI 助手。");
        sb.append("用户当前在").append(pageName(request.pageType())).append("页面。\n");
        sb.append("任务模块：").append(moduleDescription(request.module())).append("\n\n");

        /* 页面完整内容快照（文本+图片+文件链接+表格+表单） */
        if (StringUtils.hasText(request.pageSnapshot())) {
            sb.append("以下是用户当前页面的完整内容快照：\n");
            sb.append(request.pageSnapshot());
            sb.append("\n\n");
        }

        /* 页面数据上下文（作为补充） */
        String pageDataJson = toJson(request.pageData());
        if (StringUtils.hasText(pageDataJson) && !pageDataJson.equals("{}")) {
            sb.append("页面数据上下文（JSON 格式）：\n");
            sb.append(pageDataJson);
            sb.append("\n\n");
        }

        sb.append("请用简洁的中文回复，提供准确、实用的帮助。");
        return sb.toString();
    }

    /**
     * 根据模块返回任务描述。
     */
    private String moduleDescription(String module) {
        if (module == null) return "通用问答";
        return switch (module) {
            case "summarize" -> "页面总结 - 请对当前页面内容进行总结，提炼关键信息和数据";
            case "grading" -> "批改作业 - 请帮助用户进行作业批改，分析提交情况并给出评分建议";
            case "plagiarism" -> "AI查重 - 请帮助用户进行查重分析，检查文本相似度和潜在抄袭问题";
            case "general" -> "询问其他 - 请根据用户的问题和页面上下文进行回答";
            default -> "通用问答";
        };
    }

    /**
     * 前三个模块的默认提示词（当用户未输入消息时使用）。
     */
    private String defaultPromptForModule(String module) {
        if (module == null) return "请帮助我";
        return switch (module) {
            case "summarize" -> "请对当前页面内容进行总结";
            case "grading" -> "请帮我批改当前页面的作业";
            case "plagiarism" -> "请对当前页面内容进行查重分析";
            default -> "请帮助我";
        };
    }

    /**
     * 将请求中的历史消息转换为 DeepSeek API 所需的格式。
     */
    private List<Map<String, String>> buildHistoryMessages(List<AiHistoryMessage> history) {
        List<Map<String, String>> result = new ArrayList<>();
        if (history == null) return result;
        for (AiHistoryMessage msg : history) {
            Map<String, String> entry = new HashMap<>();
            entry.put("role", msg.role());
            entry.put("content", msg.content());
            result.add(entry);
        }
        return result;
    }

    private String pageName(String pageType) {
        if (pageType == null) return "当前";
        return switch (pageType) {
            case "teacher-homework-detail" -> "教师作业详情";
            case "student-homework-detail" -> "学生作业详情";
            case "teacher-member-page" -> "教师成员管理";
            case "material-study-page" -> "资料学习";
            case "topic-detail-page" -> "话题详情";
            case "user-setting-page" -> "用户设置";
            case "teacher-dashboard" -> "教师主页";
            case "student-dashboard" -> "学生主页";
            case "teacher-course-detail" -> "教师课程详情";
            case "student-course-detail" -> "学生课程详情";
            default -> "当前";
        };
    }

    private AiMessage newMessage(
            String conversationId,
            String role,
            String content,
            String pageDataJson,
            LocalDateTime now
    ) {
        AiMessage message = new AiMessage();
        message.setId(UUID.randomUUID().toString());
        message.setConversationId(conversationId);
        message.setRole(role);
        message.setContent(content);
        message.setPageDataJson(pageDataJson);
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
}
