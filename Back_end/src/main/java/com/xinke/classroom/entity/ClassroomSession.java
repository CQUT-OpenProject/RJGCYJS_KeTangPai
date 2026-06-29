package com.xinke.classroom.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("classroom_sessions")
public class ClassroomSession {
    @TableId
    public String id;
    public String courseId;
    public String startedBy;
    public LocalDateTime startTime;
    public LocalDateTime endTime;
    public String status;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

