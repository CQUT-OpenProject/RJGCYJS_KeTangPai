package com.xinke.classroom.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("classroom_records")
public class ClassroomRecord {
    @TableId
    public String id;
    public String courseId;
    public String sessionId;
    public String recordUrl;
    public String status;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

