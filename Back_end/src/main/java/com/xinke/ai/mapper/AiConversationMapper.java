package com.xinke.ai.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.xinke.ai.entity.AiConversation;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface AiConversationMapper extends BaseMapper<AiConversation> {
}/**自动接口  继承basemapper   无需手写sql和xml */

