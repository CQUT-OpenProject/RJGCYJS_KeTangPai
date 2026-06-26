package com.xinke.ai.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import com.xinke.ai.dto.AiChatRequest;
import com.xinke.ai.service.AiService;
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

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    /** 发起 AI 对话并返回本轮回复。 */
    @PostMapping("/chat")
    @SaCheckLogin
    public AiChatVO chat(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody AiChatRequest request
    ) {
        return aiService.chat(authorization, request);
    }
}

