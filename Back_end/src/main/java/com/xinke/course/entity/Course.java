package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("courses")
@Data
public class Course {

    @TableId
    private String id;
    private String name;
    private String classInfo;
    private String joinCode;
    private String instructorId;
    private String instructorName;
    private String semester;
    private String type;
    private String status;
    private String description;
    private String schedule;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
