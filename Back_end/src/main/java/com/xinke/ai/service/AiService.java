package com.xinke.ai.service;

import com.xinke.ai.dto.AiChatRequest;
import com.xinke.ai.vo.AiChatVO;

public interface AiService {

    AiChatVO chat(String authorization, AiChatRequest request);
}

