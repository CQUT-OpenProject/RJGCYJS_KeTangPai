package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("course_members")
@Data
public class CourseMember {

    @TableId
    private String id;
    private String courseId;
    private String userId;
    private String role;
    private Integer pinned;
    private Integer archived;
    private Integer displayOrder;
    private LocalDateTime joinedAt;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
