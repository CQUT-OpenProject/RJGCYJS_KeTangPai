package com.xinke.ai.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.ai.dto.AiChatRequest;
import com.xinke.ai.service.impl.AiServiceImpl;
import com.xinke.ai.vo.AiChatVO;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/ai")
public class AiController {

    private final AiServiceImpl aiService;

    public AiController(AiServiceImpl aiService) {
        this.aiService = aiService;
    }

    /** 发起 AI 对话并返回本轮回复。 */
    @PostMapping("/chat")
    @SaCheckLogin
    public AiChatVO chat(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody AiChatRequest request/**支撑快捷命令 */
    ) {
        return aiService.chat(authorization, request);
    }/** */
}

