package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("course_activities")
@Data
public class CourseActivity {

    @TableId
    private String id;
    private String courseId;
    private String chapterId;
    private String title;
    private String type;
    private String content;
    private LocalDateTime deadline;
    private String assignmentType;
    private BigDecimal totalScore;
    private String status;
    private Integer displayOrder;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
