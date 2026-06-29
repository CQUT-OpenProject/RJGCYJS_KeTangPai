package com.xinke.classroom.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("classroom_questions")
public class ClassroomQuestion {
    @TableId
    public String id;
    public String courseId;
    public String sessionId;
    public String content;
    public String createdBy;
    public LocalDateTime createdAt;
}

