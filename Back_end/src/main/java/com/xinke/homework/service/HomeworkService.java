package com.xinke.homework.service;

import com.xinke.homework.dto.ReviewHomeworkRequest;
import com.xinke.homework.dto.ReturnHomeworkRequest;
import com.xinke.homework.dto.SubmitHomeworkRequest;
import com.xinke.homework.vo.HomeworkAttachmentVO;
import com.xinke.homework.vo.HomeworkDetailVO;
import com.xinke.homework.vo.HomeworkFileResource;
import com.xinke.homework.vo.HomeworkSubmissionVO;
import org.springframework.web.multipart.MultipartFile;

public interface HomeworkService {

    HomeworkDetailVO detail(String authorization, String courseId, String homeworkId);

    HomeworkAttachmentVO uploadAttachment(String authorization, String courseId, String homeworkId, MultipartFile file);

    HomeworkAttachmentVO uploadContentAttachment(String authorization, String courseId, String homeworkId, MultipartFile file);

    HomeworkSubmissionVO submit(String authorization, String courseId, String homeworkId, SubmitHomeworkRequest request);

    HomeworkSubmissionVO review(String authorization, String courseId, String homeworkId, String submissionId, ReviewHomeworkRequest request);

    HomeworkSubmissionVO returnSubmission(String authorization, String courseId, String homeworkId, String submissionId, ReturnHomeworkRequest request);

    HomeworkFileResource downloadAttachment(String authorization, String courseId, String homeworkId, String submissionId, String attachmentId);

    HomeworkFileResource previewAttachment(String authorization, String courseId, String homeworkId, String submissionId, String attachmentId);

    HomeworkFileResource downloadContentAttachment(String authorization, String courseId, String homeworkId, String attachmentId);

    HomeworkFileResource previewContentAttachment(String authorization, String courseId, String homeworkId, String attachmentId);
}
