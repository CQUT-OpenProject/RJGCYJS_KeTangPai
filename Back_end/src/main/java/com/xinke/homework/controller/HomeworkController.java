package com.xinke.homework.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import com.xinke.common.vo.SuccessVO;
import com.xinke.homework.dto.ReviewHomeworkRequest;
import com.xinke.homework.dto.ReturnHomeworkRequest;
import com.xinke.homework.dto.SubmitHomeworkRequest;
import com.xinke.homework.service.impl.HomeworkServiceImpl;
import com.xinke.homework.vo.HomeworkAttachmentVO;
import com.xinke.homework.vo.HomeworkDetailVO;
import com.xinke.homework.vo.HomeworkFileResource;
import com.xinke.homework.vo.HomeworkSubmissionVO;
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/courses/{courseId}/homeworks/{homeworkId}")
public class HomeworkController {

    private final HomeworkServiceImpl homeworkService;

    public HomeworkController(HomeworkServiceImpl homeworkService) {
        this.homeworkService = homeworkService;
    }

    @GetMapping
    @SaCheckLogin
    public HomeworkDetailVO detail(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId
    ) {
        return homeworkService.detail(authorization, courseId, homeworkId);
    }

    @DeleteMapping
    @SaCheckRole("teacher")
    public SuccessVO delete(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId
    ) {
        return homeworkService.deleteHomework(authorization, courseId, homeworkId);
    }

    @PostMapping("/submissions/attachments")
    @SaCheckRole("student")
    public HomeworkAttachmentVO uploadAttachment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @RequestPart("file") MultipartFile file
    ) {
        return homeworkService.uploadAttachment(authorization, courseId, homeworkId, file);
    }

    @PostMapping("/attachments")
    @SaCheckRole("teacher")
    public HomeworkAttachmentVO uploadContentAttachment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @RequestPart("file") MultipartFile file
    ) {
        return homeworkService.uploadContentAttachment(authorization, courseId, homeworkId, file);
    }

    @PostMapping("/submissions/me")
    @SaCheckRole("student")
    public HomeworkSubmissionVO submit(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @RequestBody(required = false) SubmitHomeworkRequest request
    ) {
        return homeworkService.submit(authorization, courseId, homeworkId, request);
    }

    @PutMapping("/submissions/{submissionId}/review")
    @SaCheckRole("teacher")
    public HomeworkSubmissionVO review(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @Valid @RequestBody ReviewHomeworkRequest request
    ) {
        return homeworkService.review(authorization, courseId, homeworkId, submissionId, request);
    }

    @PutMapping("/submissions/{submissionId}/return")
    @SaCheckRole("teacher")
    public HomeworkSubmissionVO returnSubmission(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @RequestBody(required = false) ReturnHomeworkRequest request
    ) {
        return homeworkService.returnSubmission(authorization, courseId, homeworkId, submissionId, request);
    }

    @GetMapping("/submissions/{submissionId}/attachments/{attachmentId}/download")
    @SaCheckLogin
    public ResponseEntity<Resource> downloadAttachment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @PathVariable String attachmentId
    ) {
        HomeworkFileResource file = homeworkService.downloadAttachment(authorization, courseId, homeworkId, submissionId, attachmentId);
        return fileResponse(file, false);
    }

    @GetMapping("/submissions/{submissionId}/attachments/{attachmentId}/preview")
    @SaCheckLogin
    public ResponseEntity<Resource> previewAttachment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @PathVariable String attachmentId
    ) {
        HomeworkFileResource file = homeworkService.previewAttachment(authorization, courseId, homeworkId, submissionId, attachmentId);
        return fileResponse(file, true);
    }

    @GetMapping("/attachments/{attachmentId}/download")
    @SaCheckLogin
    public ResponseEntity<Resource> downloadContentAttachment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String attachmentId
    ) {
        HomeworkFileResource file = homeworkService.downloadContentAttachment(authorization, courseId, homeworkId, attachmentId);
        return fileResponse(file, false);
    }

    @GetMapping("/attachments/{attachmentId}/preview")
    @SaCheckLogin
    public ResponseEntity<Resource> previewContentAttachment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String attachmentId
    ) {
        HomeworkFileResource file = homeworkService.previewContentAttachment(authorization, courseId, homeworkId, attachmentId);
        return fileResponse(file, true);
    }

    private ResponseEntity<Resource> fileResponse(HomeworkFileResource file, boolean inline) {
        ContentDisposition disposition = (inline ? ContentDisposition.inline() : ContentDisposition.attachment())
                .filename(file.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.contentLength())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.resource());
    }
}
