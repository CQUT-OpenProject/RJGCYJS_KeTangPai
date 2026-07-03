package com.xinke.homework.vo;

import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CourseDetailVO;
import java.util.List;

public record HomeworkDetailVO(
        CourseDetailVO course,                              // 课程信息
        ActivityVO activity,
        HomeworkStatsVO stats,
        List<HomeworkSubmissionVO> submissions,
        HomeworkSubmissionVO mySubmission,
        List<HomeworkAttachmentVO> assignmentAttachments
) {
}
