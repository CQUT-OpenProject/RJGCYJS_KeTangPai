package com.xinke.homework.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("homework_attachments")
@Data
public class HomeworkAttachment {

    @TableId
    private String id;
    private String courseId;
    private String homeworkId;
    private String submissionId;
    private String originalName;
    private String storagePath;
    private String contentType;
    private Long sizeBytes;
    private LocalDateTime createdAt;
}
