package com.xinke.classroom.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("classroom_live_sessions")
public class ClassroomLiveSession {
    @TableId
    public String id;
    public String courseId;
    public String sessionId;
    public String liveUrl;
    public String status;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

