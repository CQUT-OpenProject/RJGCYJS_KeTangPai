package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("course_packages")
@Data
public class CoursePackage {

    @TableId
    private String id;
    private String courseId;
    private String downloadUrl;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
