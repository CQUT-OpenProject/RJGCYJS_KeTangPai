package com.xinke.ai.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xinke.ai.agent.AiAgent;
import com.xinke.ai.agent.AiAgentResult;
import com.xinke.ai.dto.AiChatRequest;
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
import java.util.UUID;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class AiServiceImpl {

    private final AiConversationMapper conversationMapper;
    private final AiMessageMapper messageMapper;
    private final AuthTokenService authTokenService;
    private final ObjectMapper objectMapper;
    private final AiAgent aiAgent;

    public AiServiceImpl(
            AiConversationMapper conversationMapper,
            AiMessageMapper messageMapper,
            AuthTokenService authTokenService,
            ObjectMapper objectMapper,
            AiAgent aiAgent
    ) {
        this.conversationMapper = conversationMapper;
        this.messageMapper = messageMapper;
        this.authTokenService = authTokenService;
        this.objectMapper = objectMapper;
        this.aiAgent = aiAgent;
    }

    @Transactional(rollbackFor = Exception.class)
    public AiChatVO chat(String authorization, AiChatRequest request) {
        LocalDateTime now = DateTimeUtils.now();
        String userId = resolveOptionalUserId(authorization);
        AiAgentResult agentResult = aiAgent.run(authorization, request);
        List<String> suggestions = buildSuggestions(request);
        String reply = buildReply(request, agentResult);

        AiConversation conversation = new AiConversation();
        conversation.setId(UUID.randomUUID().toString());
        conversation.setUserId(userId);
        conversation.setPageType(request.pageType());
        conversation.setTitle(shortTitle(request.message()));
        conversation.setContextJson(toJson(Map.of(
                "pageData", request.pageData(),
                "agentTools", agentResult.toolResults()
        )));
        conversation.setStatus("active");
        conversation.setDeleted(0);
        conversation.setCreatedAt(now);
        conversation.setUpdatedAt(now);
        conversationMapper.insert(conversation);

        messageMapper.insert(newMessage(conversation.getId(), "user", request.message(), toJson(request.pageData()), null, now));
        messageMapper.insert(newMessage(conversation.getId(), "assistant", reply, toJson(agentResult.toolResults()), toJson(suggestions), now));
        return new AiChatVO(reply, suggestions);
    }

    private String resolveOptionalUserId(String authorization) {
        if (!StringUtils.hasText(authorization)) {
            return null;
        }
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return authUser.getId();
    }

    private String buildReply(AiChatRequest request, AiAgentResult agentResult) {
        String message = request.message().trim();
        String intent = detectIntent(message);
        String pageName = pageName(request.pageType());
        String courseName = value(request.pageData(), "courseName");
        String activeTab = firstValue(request.pageData(), "activeTab", "activePanel");
        String contentMode = value(request.pageData(), "contentMode");
        String courses = joinedListValue(request.pageData(), "courses");

        StringBuilder builder = new StringBuilder();
        builder.append("我已结合").append(pageName).append("的上下文处理你的请求。");
        if (StringUtils.hasText(courseName)) {
            builder.append("\n当前课程：").append(courseName);
        }
        if (StringUtils.hasText(activeTab)) {
            builder.append("\n当前标签：").append(activeTab);
        }
        if (StringUtils.hasText(contentMode)) {
            builder.append("，视图：").append(contentMode);
        }
        if (StringUtils.hasText(courses)) {
            builder.append("\n当前课程列表：").append(courses);
        }
        if (agentResult.hasSuccessfulTools()) {
            builder.append("\n已调用数据工具：").append(agentResult.toolNames());
            builder.append("\n").append(agentResult.summary());
        }
        builder.append("\n\n").append(intentReply(intent, request.pageType(), message, courseName));
        return builder.toString();
    }

    private List<String> buildSuggestions(AiChatRequest request) {
        String intent = detectIntent(request.message());
        return switch (intent) {
            case "grading" -> List.of("生成批改标准", "整理反馈模板", "统计未提交名单");
            case "class-check" -> List.of("查看异常学生", "生成课堂小结", "安排课后任务");
            case "learning-analysis" -> List.of("分析薄弱知识点", "生成分层练习", "输出学情摘要");
            case "course-build" -> List.of("创建章节结构", "生成课程介绍", "规划教学日历");
            case "course-action" -> List.of("创建课程步骤", "整理课程信息", "查看课程成员");
            default -> pageSuggestions(request.pageType());
        };
    }

    private String detectIntent(String message) {
        if (containsAny(message, "批改", "作业", "评分", "评语")) {
            return "grading";
        }
        if (containsAny(message, "全班", "检查", "课堂检查", "异常", "未完成")) {
            return "class-check";
        }
        if (containsAny(message, "学情", "分析", "薄弱", "掌握", "成绩")) {
            return "learning-analysis";
        }
        if (containsAny(message, "章节", "内容", "课程介绍", "知识图谱", "教学日历", "课件")) {
            return "course-build";
        }
        if (containsAny(message, "创建课程", "加入课程", "加课码", "成员", "归档", "置顶")) {
            return "course-action";
        }
        return "general";
    }

    private String intentReply(String intent, String pageType, String message, String courseName) {
        String targetCourse = StringUtils.hasText(courseName) ? "“" + courseName + "”" : "当前课程";
        return switch (intent) {
            case "grading" -> "批改建议：\n1. 先按题目或任务拆分评分点，明确基础分、过程分和创新分。\n2. 对未提交、迟交和重复提交单独标记，避免影响正常成绩统计。\n3. 反馈建议采用“问题定位 + 修改建议 + 下一步练习”的结构，方便学生直接修正。";
            case "class-check" -> "全班检查建议：\n1. 先查看未完成学习活动、缺勤、低互动学生，形成需要跟进的名单。\n2. 对全班共性问题安排一次课堂讲评，对个别学生使用私信或课后任务跟进。\n3. 检查结束后可以生成课堂小结，记录本节课完成情况和下次课重点。";
            case "learning-analysis" -> "学情分析建议：\n1. 优先比较作业得分、互动参与和知识点掌握度，找出班级共性薄弱点。\n2. 对掌握不足的知识点生成分层练习：基础巩固、提升训练、综合应用三类。\n3. 将分析结论写成简短学情摘要，便于后续备课和教学归档。";
            case "course-build" -> "课程建设建议：\n1. 为" + targetCourse + "按“章节 - 学习活动 - 作业/资料”组织内容。\n2. 每个章节建议包含学习目标、课件资料、课堂互动和课后任务。\n3. 如果当前是课程详情页，可以先补齐课程介绍和教学日历，再逐步添加章节内容。";
            case "course-action" -> courseActionReply(pageType);
            default -> "可以继续围绕这条需求拆解成可执行任务。你当前的问题是：“" + message + "”。建议先明确目标对象、截止时间和期望产出，然后在当前页面完成对应的数据查看或课程操作。";
        };
    }

    private String courseActionReply(String pageType) {
        if ("teacher-dashboard".equals(pageType)) {
            return "老师端课程操作：\n1. 创建课程时填写课程名称、班级信息和学期，系统会自动生成加课码。\n2. 课程创建后会进入“我教的”列表，学生可通过加课码加入。\n3. 已有课程可以置顶、归档或进入课程详情继续建设内容。";
        }
        if ("student-dashboard".equals(pageType)) {
            return "学生端课程操作：\n1. 学生通过老师提供的 6 位加课码加入课程。\n2. 加入成功后课程会出现在“我学的”列表。\n3. 进入课程后可以查看学习活动、课程资料、成绩和学情信息。";
        }
        return "课程操作建议：先确认当前账号角色，再选择创建课程、加入课程、置顶、归档或进入详情页维护内容。";
    }

    private List<String> pageSuggestions(String pageType) {
        return switch (pageType) {
            case "teacher-homework-detail" -> List.of("Generate review tips", "List missing submissions", "Summarize homework results");
            case "student-homework-detail" -> List.of("Summarize homework requirements", "Build a submission checklist", "Explain score improvement ideas");
            case "teacher-member-page" -> List.of("Summarize class members", "Analyze member structure", "Draft communication tips");
            case "material-study-page" -> List.of("Summarize material highlights", "Generate study questions", "Create a reading summary");
            case "topic-detail-page" -> List.of("Summarize discussion points", "Draft a reply", "Extract key questions");
            case "user-setting-page" -> List.of("Check profile completeness", "Suggest account security actions", "Review notification settings");
            case "teacher-dashboard" -> List.of("创建课程步骤", "整理我教的课程", "查看课程建设建议");
            case "student-dashboard" -> List.of("加入课程步骤", "整理待学习任务", "查看学习建议");
            case "teacher-course-detail" -> List.of("生成章节结构", "设计课堂互动", "输出课程小结");
            case "student-course-detail" -> List.of("整理学习重点", "生成复习计划", "查看成绩建议");
            default -> List.of("生成操作建议", "整理当前任务", "查看相关数据");
        };
    }

    private String pageName(String pageType) {
        return switch (pageType) {
            case "teacher-homework-detail" -> "Teacher homework detail";
            case "student-homework-detail" -> "Student homework detail";
            case "teacher-member-page" -> "Teacher member page";
            case "material-study-page" -> "Material study page";
            case "topic-detail-page" -> "Topic detail page";
            case "user-setting-page" -> "User setting page";
            case "teacher-dashboard" -> "教师主页";
            case "student-dashboard" -> "学生主页";
            case "teacher-course-detail" -> "教师课程详情页";
            case "student-course-detail" -> "学生课程详情页";
            default -> "当前页面";
        };
    }

    private boolean containsAny(String text, String... keywords) {
        if (!StringUtils.hasText(text)) {
            return false;
        }
        for (String keyword : keywords) {
            if (text.contains(keyword)) {
                return true;
            }
        }
        return false;
    }

    private String joinedListValue(Map<String, Object> data, String key) {
        Object value = data.get(key);
        if (value instanceof List<?> list && !list.isEmpty()) {
            return list.stream()
                    .limit(5)
                    .map(String::valueOf)
                    .filter(StringUtils::hasText)
                    .reduce((left, right) -> left + "、" + right)
                    .orElse("");
        }
        return "";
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
        message.setId(UUID.randomUUID().toString());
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

    private String firstValue(Map<String, Object> data, String... keys) {
        for (String key : keys) {
            String current = value(data, key);
            if (StringUtils.hasText(current)) {
                return current;
            }
        }
        return "";
    }
}

