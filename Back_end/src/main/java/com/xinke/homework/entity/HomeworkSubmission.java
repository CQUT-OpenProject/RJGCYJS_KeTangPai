package com.xinke.homework.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("homework_submissions")
@Data
public class HomeworkSubmission {

    @TableId
    private String id;
    private String courseId;
    private String homeworkId;
    private String studentId;
    private String studentName;
    private String message;
    private String status;
    private BigDecimal score;
    private BigDecimal totalScore;
    private String feedback;
    private Integer wordCount;
    private Integer reviewCount;
    private LocalDateTime submittedAt;
    private LocalDateTime reviewedAt;
    private String reviewedBy;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
