package com.xinke.homework.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import cn.dev33.satoken.stp.StpUtil;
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

    /**
     * 获取作业详情
     */
    @GetMapping
    @SaCheckLogin
    public HomeworkDetailVO detail(
            @PathVariable String courseId,
            @PathVariable String homeworkId
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.detail(token, courseId, homeworkId);
    }

    /**
     * 删除对应的作业
     */
    @DeleteMapping
    @SaCheckRole("teacher")
    public SuccessVO delete(
            @PathVariable String courseId,
            @PathVariable String homeworkId
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.deleteHomework(token, courseId, homeworkId);
    }

    /**
     * 上传文件
     * 学生专用
     */
    @PostMapping("/submissions/attachments")
    @SaCheckRole("student")
    public HomeworkAttachmentVO uploadAttachment(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @RequestPart("file") MultipartFile file
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.uploadAttachment(token, courseId, homeworkId, file);
    }

    /**
     * 上传文件
     * 老师专用
     */
    @PostMapping("/attachments")
    @SaCheckRole("teacher")
    public HomeworkAttachmentVO uploadContentAttachment(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @RequestPart("file") MultipartFile file
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.uploadContentAttachment(token, courseId, homeworkId, file);
    }

    @PostMapping("/submissions/me")
    @SaCheckRole("student")
    public HomeworkSubmissionVO submit(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @RequestBody(required = false) SubmitHomeworkRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.submit(token, courseId, homeworkId, request);
    }

    @PutMapping("/submissions/{submissionId}/review")
    @SaCheckRole("teacher")
    public HomeworkSubmissionVO review(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @Valid @RequestBody ReviewHomeworkRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.review(token, courseId, homeworkId, submissionId, request);
    }

    @PutMapping("/submissions/{submissionId}/return")
    @SaCheckRole("teacher")
    public HomeworkSubmissionVO returnSubmission(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @RequestBody(required = false) ReturnHomeworkRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return homeworkService.returnSubmission(token, courseId, homeworkId, submissionId, request);
    }

    /**
     * 下载文件
     */
    @GetMapping("/submissions/{submissionId}/attachments/{attachmentId}/download")
    @SaCheckLogin
    public ResponseEntity<Resource> downloadAttachment(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @PathVariable String attachmentId
    ) {
        String token = StpUtil.getTokenValue();
        HomeworkFileResource file = homeworkService.downloadAttachment(token, courseId, homeworkId, submissionId, attachmentId);
        return fileResponse(file, false);
    }

    @GetMapping("/submissions/{submissionId}/attachments/{attachmentId}/preview")
    @SaCheckLogin
    public ResponseEntity<Resource> previewAttachment(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String submissionId,
            @PathVariable String attachmentId
    ) {
        String token = StpUtil.getTokenValue();
        HomeworkFileResource file = homeworkService.previewAttachment(token, courseId, homeworkId, submissionId, attachmentId);
        return fileResponse(file, true);
    }

    @GetMapping("/attachments/{attachmentId}/download")
    @SaCheckLogin
    public ResponseEntity<Resource> downloadContentAttachment(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String attachmentId
    ) {
        String token = StpUtil.getTokenValue();
        HomeworkFileResource file = homeworkService.downloadContentAttachment(token, courseId, homeworkId, attachmentId);
        return fileResponse(file, false);
    }

    @GetMapping("/attachments/{attachmentId}/preview")
    @SaCheckLogin
    public ResponseEntity<Resource> previewContentAttachment(
            @PathVariable String courseId,
            @PathVariable String homeworkId,
            @PathVariable String attachmentId
    ) {
        String token = StpUtil.getTokenValue();
        HomeworkFileResource file = homeworkService.previewContentAttachment(token, courseId, homeworkId, attachmentId);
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
