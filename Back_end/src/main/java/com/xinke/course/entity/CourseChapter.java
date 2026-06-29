package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("course_chapters")
@Data
public class CourseChapter {

    @TableId
    private String id;
    private String courseId;
    private String title;
    private Integer displayOrder;
    private Integer deleted;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
