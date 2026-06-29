package com.xinke.classroom.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("classroom_rush_answers")
public class ClassroomRushAnswer {
    @TableId
    public String id;
    public String courseId;
    public String sessionId;
    public String question;
    public String status;
    public String createdBy;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

