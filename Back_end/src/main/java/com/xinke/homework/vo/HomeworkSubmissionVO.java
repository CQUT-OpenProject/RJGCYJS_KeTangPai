package com.xinke.homework.vo;

import com.xinke.homework.entity.HomeworkSubmission;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record HomeworkSubmissionVO(
        String id,
        String homeworkId,
        String studentId,
        String studentName,
        String studentNo,
        String avatar,
        String tag,
        String groupName,
        LocalDateTime submittedAt,
        String status,
        Integer wordCount,
        Integer reviewCount,
        BigDecimal score,
        BigDecimal totalScore,
        Boolean canReview,
        LocalDateTime reviewedAt,
        String reviewedBy,
        String message,
        String feedback,
        List<HomeworkAttachmentVO> attachments
) {
    public static HomeworkSubmissionVO of(HomeworkSubmission submission, String avatar, List<HomeworkAttachmentVO> attachments) {
        return new HomeworkSubmissionVO(
                submission.getId(),
                submission.getHomeworkId(),
                submission.getStudentId(),
                submission.getStudentName(),
                null,
                avatar,
                null,
                null,
                submission.getSubmittedAt(),
                submission.getStatus(),
                submission.getWordCount(),
                submission.getReviewCount(),
                submission.getScore(),
                submission.getTotalScore(),
                !"unsubmitted".equals(submission.getStatus()) && !"draft".equals(submission.getStatus()),
                submission.getReviewedAt(),
                submission.getReviewedBy(),
                submission.getMessage(),
                submission.getFeedback(),
                attachments
        );
    }
}
