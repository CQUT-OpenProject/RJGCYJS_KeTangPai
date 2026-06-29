package com.xinke.course.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Data;

@TableName("course_calendar_events")
@Data
public class CourseCalendarEvent {

    @TableId
    private String id;
    private String courseId;
    private String title;
    private LocalDate eventDate;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
