package com.xinke.classroom.entity;

import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.time.LocalDate;
import java.time.LocalDateTime;
import lombok.Data;

@Data
@TableName("attendance_records")
public class AttendanceRecord {
    @TableId
    public String id;
    public String courseId;
    public String sessionId;
    public String studentId;
    public String studentName;
    public LocalDate attendanceDate;
    public String status;
    public String method;
    public LocalDateTime createdAt;
    public LocalDateTime updatedAt;
}

