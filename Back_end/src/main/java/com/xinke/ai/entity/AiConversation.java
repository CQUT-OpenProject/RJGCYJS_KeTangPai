package com.xinke.ai.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("ai_conversations")
@Data
public class AiConversation {
    /** 映射mybatis orm 数据库表 */
    @TableId
    private String id;
    /** 用户id */
    private String userId;
    /** 页面类型 */
    private String pageType;
    /** 标题 */
    private String title;
    /** 上下文json */
    private String contextJson;
    /** 状态 */
    private String status;
    /** 是否删除 */
    private Integer deleted;
    /** 创建时间 */
    private LocalDateTime createdAt;
    /** 更新时间 */
    private LocalDateTime updatedAt;
}
