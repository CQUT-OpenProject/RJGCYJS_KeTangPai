package com.xinke.homework.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.xinke.homework.entity.*;
import com.xinke.homework.mapper.HomeworkGradeMapper;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.vo.SuccessVO;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseActivity;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.mapper.CourseActivityMapper;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CourseDetailVO;
import com.xinke.homework.HomeworkStorageProperties;
import com.xinke.homework.dto.ReviewHomeworkRequest;
import com.xinke.homework.dto.ReturnHomeworkRequest;
import com.xinke.homework.dto.SubmitHomeworkRequest;
import com.xinke.homework.mapper.HomeworkAttachmentMapper;
import com.xinke.homework.mapper.HomeworkContentAttachmentMapper;
import com.xinke.homework.mapper.HomeworkSubmissionMapper;
import com.xinke.homework.vo.HomeworkAttachmentVO;
import com.xinke.homework.vo.HomeworkDetailVO;
import com.xinke.homework.vo.HomeworkFileResource;
import com.xinke.homework.vo.HomeworkStatsVO;
import com.xinke.homework.vo.HomeworkSubmissionVO;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.apache.poi.hwpf.HWPFDocument;
import org.apache.poi.hwpf.extractor.WordExtractor;
import org.apache.poi.xwpf.extractor.XWPFWordExtractor;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

/**
 * 作业模块业务实现
 */
@Service
public class HomeworkServiceImpl {

    private static final String ROLE_TEACHER = "teacher";
    private static final String ROLE_STUDENT = "student";
    private static final String TYPE_HOMEWORK = "homework";
    private static final String STATUS_DRAFT = "draft";
    private static final String STATUS_SUBMITTED = "submitted";
    private static final String STATUS_REVIEWED = "reviewed";
    private static final String STATUS_RETURNED = "returned";
    private static final String STATUS_UNSUBMITTED = "unsubmitted";
    private static final BigDecimal DEFAULT_TOTAL_SCORE = BigDecimal.valueOf(100);

    private final AuthTokenService authTokenService;
    private final CourseMapper courseMapper;
    private final CourseMemberMapper courseMemberMapper;
    private final CourseActivityMapper courseActivityMapper;
    private final UserMapper userMapper;
    private final HomeworkSubmissionMapper homeworkSubmissionMapper;
    private final HomeworkAttachmentMapper homeworkAttachmentMapper;
    private final HomeworkContentAttachmentMapper homeworkContentAttachmentMapper;
    private final HomeworkGradeMapper homeworkGradeMapper;
    private final HomeworkStorageProperties storageProperties;

    public HomeworkServiceImpl(
            AuthTokenService authTokenService,
            CourseMapper courseMapper,
            CourseMemberMapper courseMemberMapper,
            CourseActivityMapper courseActivityMapper,
            UserMapper userMapper,
            HomeworkSubmissionMapper homeworkSubmissionMapper,
            HomeworkAttachmentMapper homeworkAttachmentMapper,
            HomeworkContentAttachmentMapper homeworkContentAttachmentMapper,
            HomeworkGradeMapper homeworkGradeMapper,
            HomeworkStorageProperties storageProperties
    ) {
        this.authTokenService = authTokenService;
        this.courseMapper = courseMapper;
        this.courseMemberMapper = courseMemberMapper;
        this.courseActivityMapper = courseActivityMapper;
        this.userMapper = userMapper;
        this.homeworkSubmissionMapper = homeworkSubmissionMapper;
        this.homeworkAttachmentMapper = homeworkAttachmentMapper;
        this.homeworkContentAttachmentMapper = homeworkContentAttachmentMapper;
        this.homeworkGradeMapper = homeworkGradeMapper;
        this.storageProperties = storageProperties;
    }

    /**
     * 获取作业详情
     * // todo 此处AI写的，一堆问题，需要重构
     */
    public HomeworkDetailVO detail(String authorization, String courseId, String homeworkId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember requester = requireMember(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        List<CourseMember> studentMembers = listStudentMembers(course.getId());
        List<HomeworkSubmission> storedSubmissions = listStoredSubmissions(course.getId(), activity.getId());
        Map<String, HomeworkSubmission> byStudentId = new HashMap<>();
        for (HomeworkSubmission submission : storedSubmissions) {
            byStudentId.put(submission.getStudentId(), submission);
        }

        List<HomeworkSubmissionVO> rows = new ArrayList<>();
        HomeworkSubmissionVO mySubmission = null;
        for (CourseMember member : studentMembers) {
            HomeworkSubmission submission = byStudentId.get(member.getUserId());
            User student = userMapper.selectById(member.getUserId());
            HomeworkSubmissionVO row = submission == null
                    ? unsubmittedRow(activity, member, student)
                    : toSubmissionVO(submission, student);
            if (member.getUserId().equals(authUser.getId())) {
                mySubmission = row;
            }
            if (ROLE_TEACHER.equals(requester.getRole()) || member.getUserId().equals(authUser.getId())) {
                rows.add(row);
            }
        }

        HomeworkStatsVO stats = buildStats(studentMembers.size(), storedSubmissions);
        CourseDetailVO courseVO = CourseDetailVO.of(course, countMembers(course.getId()), requester.getPinned() != null && requester.getPinned() == 1);
        List<HomeworkAttachmentVO> assignmentAttachments = homeworkContentAttachmentMapper.selectList(new LambdaQueryWrapper<HomeworkContentAttachment>()
                        .eq(HomeworkContentAttachment::getCourseId, course.getId())
                        .eq(HomeworkContentAttachment::getHomeworkId, activity.getId())
                        .orderByAsc(HomeworkContentAttachment::getCreatedAt))
                .stream()
                .map(HomeworkAttachmentVO::ofContent)
                .toList();
        return new HomeworkDetailVO(courseVO, ActivityVO.from(activity), stats, rows, mySubmission, assignmentAttachments);
    }

    /**
     * 老师上传文件
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkAttachmentVO uploadAttachment(String authorization, String courseId, String homeworkId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "上传文件不能为空");
        }
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireStudent(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        User student = getUser(authUser.getId());
        HomeworkSubmission submission = findOrCreateStudentSubmission(course.getId(), activity, student);

        LocalDateTime now = DateTimeUtils.now();
        String attachmentId = UUID.randomUUID().toString();
        String originalName = StringUtils.hasText(file.getOriginalFilename()) ? file.getOriginalFilename() : "homework-file";
        if ("other".equals(fileKind(originalName, file.getContentType()))) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "仅支持上传图片、文本、PDF、Word 或 ZIP 作业文件");
        }
        String safeName = sanitizeFileName(originalName);
        Path targetPath = buildStoragePath(course.getId(), activity.getId(), submission.getId(), attachmentId + "-" + safeName);

        try {
            Files.createDirectories(targetPath.getParent());
            file.transferTo(targetPath);
        } catch (IOException exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "作业附件保存失败");
        }

        HomeworkAttachment attachment = new HomeworkAttachment();
        attachment.setId(attachmentId);
        attachment.setCourseId(course.getId());
        attachment.setHomeworkId(activity.getId());
        attachment.setSubmissionId(submission.getId());
        attachment.setOriginalName(originalName);
        attachment.setStoragePath(targetPath.toString());
        attachment.setContentType(file.getContentType());
        attachment.setSizeBytes(file.getSize());
        attachment.setCreatedAt(now);
        homeworkAttachmentMapper.insert(attachment);
        return HomeworkAttachmentVO.of(attachment);
    }

    /**
     * 学生上传文件
     * @param authorization
     * @param courseId
     * @param homeworkId
     * @param file
     * @return
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkAttachmentVO uploadContentAttachment(String authorization, String courseId, String homeworkId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "上传文件不能为空");
        }
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);

        LocalDateTime now = DateTimeUtils.now();
        String attachmentId = UUID.randomUUID().toString();
        String originalName = StringUtils.hasText(file.getOriginalFilename()) ? file.getOriginalFilename() : "homework-content-file";
        String kind = fileKind(originalName, file.getContentType());
        if (!isAllowedContentAttachment(kind)) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "仅支持上传图片、文本、PDF、Word 或 ZIP 文件");
        }
        String safeName = sanitizeFileName(originalName);
        Path targetPath = buildStoragePath(course.getId(), activity.getId(), "_content", attachmentId + "-" + safeName);

        try {
            Files.createDirectories(targetPath.getParent());
            file.transferTo(targetPath);
        } catch (IOException exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "作业内容附件保存失败");
        }

        HomeworkContentAttachment attachment = new HomeworkContentAttachment();
        attachment.setId(attachmentId);
        attachment.setCourseId(course.getId());
        attachment.setHomeworkId(activity.getId());
        attachment.setOriginalName(originalName);
        attachment.setStoragePath(targetPath.toString());
        attachment.setContentType(file.getContentType());
        attachment.setSizeBytes(file.getSize());
        attachment.setCreatedAt(now);
        homeworkContentAttachmentMapper.insert(attachment);
        return HomeworkAttachmentVO.ofContent(attachment);
    }

    /**
     * 学生提交作业
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkSubmissionVO submit(String authorization, String courseId, String homeworkId, SubmitHomeworkRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireStudent(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        User student = getUser(authUser.getId());
        HomeworkSubmission submission = findOrCreateStudentSubmission(course.getId(), activity, student);
        List<HomeworkAttachment> attachments = homeworkAttachmentMapper.selectList(new LambdaQueryWrapper<HomeworkAttachment>()
                .eq(HomeworkAttachment::getSubmissionId, submission.getId()));
        if (attachments.isEmpty()) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "请先上传作业附件");
        }
        if (request != null && request.attachmentIds() != null && !request.attachmentIds().isEmpty()) {
            for (String attachmentId : request.attachmentIds()) {
                boolean matched = attachments.stream().anyMatch(attachment -> attachment.getId().equals(attachmentId));
                if (!matched) {
                    throw new BusinessException(ResponseCode.BAD_REQUEST, "作业附件不属于当前提交");
                }
            }
        }
        LocalDateTime now = DateTimeUtils.now();
        String message = request == null ? "" : request.message();

        submission.setMessage(message);
        submission.setStatus(STATUS_SUBMITTED);
        submission.setScore(null);
        submission.setFeedback(null);
        submission.setReviewedAt(null);
        submission.setReviewedBy(null);
        submission.setSubmittedAt(now);
        submission.setWordCount(countWords(message));
        submission.setUpdatedAt(now);
        homeworkSubmissionMapper.updateById(submission);
        return toSubmissionVO(submission, student);
    }

    /**
     * 老师批阅作业
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkSubmissionVO review(String authorization, String courseId, String homeworkId, String submissionId, ReviewHomeworkRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        HomeworkSubmission submission = homeworkSubmissionMapper.selectById(submissionId);
        if (submission == null || !course.getId().equals(submission.getCourseId()) || !activity.getId().equals(submission.getHomeworkId())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业提交不存在");
        }
        if (STATUS_DRAFT.equals(submission.getStatus())) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "学生尚未确认提交");
        }

        BigDecimal score = request.score();
        BigDecimal totalScore = request.totalScore() == null ? homeworkTotalScore(activity) : request.totalScore();
        if (score != null && score.compareTo(totalScore) > 0) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "分数不能超过满分");
        }
        LocalDateTime now = DateTimeUtils.now();
        submission.setStatus(STATUS_REVIEWED);
        submission.setScore(score);
        submission.setTotalScore(totalScore);
        submission.setFeedback(request.feedback());
        submission.setReviewedBy(authUser.getId());
        submission.setReviewedAt(now);
        submission.setReviewCount(submission.getReviewCount() == null ? 1 : submission.getReviewCount() + 1);
        submission.setUpdatedAt(now);
        homeworkSubmissionMapper.updateById(submission);
        if (score == null) {
            deleteGrade(course.getId(), activity.getId(), submission.getStudentId());
        } else {
            upsertGrade(course.getId(), activity.getId(), submission, now);
        }
        return toSubmissionVO(submission, userMapper.selectById(submission.getStudentId()));
    }

    /**
     * 下载文件
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkSubmissionVO returnSubmission(String authorization, String courseId, String homeworkId, String submissionId, ReturnHomeworkRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        HomeworkSubmission submission = homeworkSubmissionMapper.selectById(submissionId);
        if (submission == null || !course.getId().equals(submission.getCourseId()) || !activity.getId().equals(submission.getHomeworkId())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业提交不存在");
        }
        if (STATUS_DRAFT.equals(submission.getStatus()) || STATUS_UNSUBMITTED.equals(submission.getStatus())) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "学生尚未提交作业");
        }

        LocalDateTime now = DateTimeUtils.now();
        submission.setStatus(STATUS_RETURNED);
        submission.setScore(null);
        submission.setFeedback(request == null ? null : request.feedback());
        submission.setReviewedBy(authUser.getId());
        submission.setReviewedAt(now);
        submission.setReviewCount(submission.getReviewCount() == null ? 1 : submission.getReviewCount() + 1);
        submission.setUpdatedAt(now);
        homeworkSubmissionMapper.updateById(submission);
        deleteGrade(course.getId(), activity.getId(), submission.getStudentId());
        return toSubmissionVO(submission, userMapper.selectById(submission.getStudentId()));
    }

    public HomeworkFileResource downloadAttachment(String authorization, String courseId, String homeworkId, String submissionId, String attachmentId) {
        HomeworkAttachment attachment = resolveAttachmentForRead(authorization, courseId, homeworkId, submissionId, attachmentId);
        return fileResource(attachment, false);
    }

    /**
     * 预览文件
     */
    public HomeworkFileResource previewAttachment(String authorization, String courseId, String homeworkId, String submissionId, String attachmentId) {
        HomeworkAttachment attachment = resolveAttachmentForRead(authorization, courseId, homeworkId, submissionId, attachmentId);
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("zip".equals(kind)) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "压缩包不支持在线预览，请下载后查看");
        }
        if ("doc".equals(kind) || "docx".equals(kind)) {
            return wordPreviewResource(attachment, kind);
        }
        return fileResource(attachment, true);
    }

    /**
     * 老师删除作业
     */
    @Transactional(rollbackFor = Exception.class)
    public SuccessVO deleteHomework(String authorization, String courseId, String homeworkId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);

        LocalDateTime now = DateTimeUtils.now();
        int updated = courseActivityMapper.update(null, new UpdateWrapper<CourseActivity>()
                .eq("deleted", 0)
                .eq("course_id", course.getId())
                .eq("id", activity.getId())
                .eq("type", TYPE_HOMEWORK)
                .set("deleted", 1)
                .set("updated_at", now));
        if (updated == 0) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业不存在");
        }

        homeworkSubmissionMapper.delete(new LambdaQueryWrapper<HomeworkSubmission>()
                .eq(HomeworkSubmission::getCourseId, course.getId())
                .eq(HomeworkSubmission::getHomeworkId, activity.getId()));

        homeworkAttachmentMapper.delete(new LambdaQueryWrapper<HomeworkAttachment>()
                .eq(HomeworkAttachment::getCourseId, course.getId())
                .eq(HomeworkAttachment::getHomeworkId, activity.getId()));

        homeworkContentAttachmentMapper.delete(new LambdaQueryWrapper<HomeworkContentAttachment>()
                .eq(HomeworkContentAttachment::getCourseId, course.getId())
                .eq(HomeworkContentAttachment::getHomeworkId, activity.getId()));

        homeworkGradeMapper.delete(new LambdaQueryWrapper<HomeworkGrade>()
                .eq(HomeworkGrade::getCourseId, course.getId())
                .eq(HomeworkGrade::getType, TYPE_HOMEWORK)
                .eq(HomeworkGrade::getSourceId, activity.getId()));

        return new SuccessVO(true);
    }

    public HomeworkFileResource downloadContentAttachment(String authorization, String courseId, String homeworkId, String attachmentId) {
        HomeworkContentAttachment attachment = resolveContentAttachmentForRead(authorization, courseId, homeworkId, attachmentId);
        return fileResource(attachment, false);
    }

    public HomeworkFileResource previewContentAttachment(String authorization, String courseId, String homeworkId, String attachmentId) {
        HomeworkContentAttachment attachment = resolveContentAttachmentForRead(authorization, courseId, homeworkId, attachmentId);
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("zip".equals(kind)) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "压缩包不支持在线预览，请下载后查看");
        }
        if ("doc".equals(kind) || "docx".equals(kind)) {
            return wordPreviewResource(attachment.getStoragePath(), attachment.getOriginalName(), kind);
        }
        return fileResource(attachment, true);
    }

    private Course resolveCourse(String courseId) {
        Course course = courseMapper.selectById(courseId);
        if (course == null || course.getDeleted() == null || course.getDeleted() == 1) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "课程不存在");
        }
        return course;
    }

    private CourseActivity resolveHomeworkActivity(String courseId, String homeworkId) {
        CourseActivity activity = courseActivityMapper.selectOne(new LambdaQueryWrapper<CourseActivity>()
                .eq(CourseActivity::getDeleted, 0)
                .eq(CourseActivity::getCourseId, courseId)
                .eq(CourseActivity::getId, homeworkId)
                .eq(CourseActivity::getType, TYPE_HOMEWORK)
                .last("LIMIT 1"));
        if (activity == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业不存在");
        }
        return activity;
    }

    private CourseMember requireMember(String courseId, String userId) {
        CourseMember member = courseMemberMapper.selectOne(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId)
                .eq(CourseMember::getUserId, userId)
                .last("LIMIT 1"));
        if (member == null) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "非课程成员");
        }
        return member;
    }

    private void requireTeacher(String courseId, String userId) {
        CourseMember member = requireMember(courseId, userId);
        if (!ROLE_TEACHER.equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有课程教师可以操作");
        }
    }

    private void requireStudent(String courseId, String userId) {
        CourseMember member = requireMember(courseId, userId);
        if (!ROLE_STUDENT.equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有课程学生可以提交作业");
        }
    }

    private User getUser(String userId) {
        User user = userMapper.selectById(userId);
        if (user == null || user.getDeleted() == null || user.getDeleted() == 1) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED, "用户不存在或已禁用");
        }
        return user;
    }

    private List<CourseMember> listStudentMembers(String courseId) {
        return courseMemberMapper.selectList(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId)
                .eq(CourseMember::getRole, ROLE_STUDENT)
                .orderByAsc(CourseMember::getJoinedAt));
    }

    private List<HomeworkSubmission> listStoredSubmissions(String courseId, String homeworkId) {
        return homeworkSubmissionMapper.selectList(new LambdaQueryWrapper<HomeworkSubmission>()
                .eq(HomeworkSubmission::getCourseId, courseId)
                .eq(HomeworkSubmission::getHomeworkId, homeworkId)
                .orderByDesc(HomeworkSubmission::getSubmittedAt)
                .orderByDesc(HomeworkSubmission::getUpdatedAt));
    }

    private HomeworkSubmission findOrCreateStudentSubmission(String courseId, CourseActivity activity, User student) {
        HomeworkSubmission submission = homeworkSubmissionMapper.selectOne(new LambdaQueryWrapper<HomeworkSubmission>()
                .eq(HomeworkSubmission::getCourseId, courseId)
                .eq(HomeworkSubmission::getHomeworkId, activity.getId())
                .eq(HomeworkSubmission::getStudentId, student.getId())
                .last("LIMIT 1"));
        if (submission != null) {
            submission.setStudentName(student.getName());
            submission.setUpdatedAt(DateTimeUtils.now());
            homeworkSubmissionMapper.updateById(submission);
            return submission;
        }

        LocalDateTime now = DateTimeUtils.now();
        HomeworkSubmission created = new HomeworkSubmission();
        created.setId(UUID.randomUUID().toString());
        created.setCourseId(courseId);
        created.setHomeworkId(activity.getId());
        created.setStudentId(student.getId());
        created.setStudentName(student.getName());
        created.setStatus(STATUS_DRAFT);
        created.setTotalScore(homeworkTotalScore(activity));
        created.setWordCount(0);
        created.setReviewCount(0);
        created.setCreatedAt(now);
        created.setUpdatedAt(now);
        homeworkSubmissionMapper.insert(created);
        return created;
    }

    private HomeworkSubmissionVO unsubmittedRow(CourseActivity activity, CourseMember member, User student) {
        HomeworkSubmission submission = new HomeworkSubmission();
        submission.setId(activity.getId() + ":" + member.getUserId());
        submission.setCourseId(activity.getCourseId());
        submission.setHomeworkId(activity.getId());
        submission.setStudentId(member.getUserId());
        submission.setStudentName(student == null ? "" : student.getName());
        submission.setStatus(STATUS_UNSUBMITTED);
        submission.setTotalScore(homeworkTotalScore(activity));
        submission.setWordCount(0);
        submission.setReviewCount(0);
        return HomeworkSubmissionVO.of(submission, student == null ? null : student.getAvatar(), List.of());
    }

    private HomeworkSubmissionVO toSubmissionVO(HomeworkSubmission submission, User student) {
        List<HomeworkAttachmentVO> attachments = homeworkAttachmentMapper.selectList(new LambdaQueryWrapper<HomeworkAttachment>()
                        .eq(HomeworkAttachment::getSubmissionId, submission.getId())
                        .orderByAsc(HomeworkAttachment::getCreatedAt))
                .stream()
                .map(HomeworkAttachmentVO::of)
                .toList();
        return HomeworkSubmissionVO.of(submission, student == null ? null : student.getAvatar(), attachments);
    }

    private HomeworkAttachment resolveAttachmentForRead(
            String authorization,
            String courseId,
            String homeworkId,
            String submissionId,
            String attachmentId
    ) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        HomeworkSubmission submission = homeworkSubmissionMapper.selectById(submissionId);
        if (submission == null || !course.getId().equals(submission.getCourseId()) || !activity.getId().equals(submission.getHomeworkId())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业提交不存在");
        }
        if (!ROLE_TEACHER.equals(member.getRole()) && !authUser.getId().equals(submission.getStudentId())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "无权查看该作业附件");
        }
        HomeworkAttachment attachment = homeworkAttachmentMapper.selectById(attachmentId);
        if (attachment == null || !submission.getId().equals(attachment.getSubmissionId())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业附件不存在");
        }
        return attachment;
    }

    private HomeworkContentAttachment resolveContentAttachmentForRead(
            String authorization,
            String courseId,
            String homeworkId,
            String attachmentId
    ) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        HomeworkContentAttachment attachment = homeworkContentAttachmentMapper.selectById(attachmentId);
        if (attachment == null
                || !course.getId().equals(attachment.getCourseId())
                || !activity.getId().equals(attachment.getHomeworkId())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业内容附件不存在");
        }
        return attachment;
    }

    private HomeworkFileResource fileResource(HomeworkAttachment attachment, boolean inline) {
        Path path = Path.of(attachment.getStoragePath()).toAbsolutePath().normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业附件文件不存在");
        }
        Resource resource = new FileSystemResource(path);
        String contentType = inline ? previewContentType(attachment) : downloadContentType(attachment);
        return new HomeworkFileResource(resource, attachment.getOriginalName(), contentType, attachment.getSizeBytes() == null ? 0L : attachment.getSizeBytes());
    }

    private HomeworkFileResource fileResource(HomeworkContentAttachment attachment, boolean inline) {
        Path path = Path.of(attachment.getStoragePath()).toAbsolutePath().normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业内容附件文件不存在");
        }
        Resource resource = new FileSystemResource(path);
        String contentType = inline ? previewContentType(attachment) : downloadContentType(attachment);
        return new HomeworkFileResource(resource, attachment.getOriginalName(), contentType, attachment.getSizeBytes() == null ? 0L : attachment.getSizeBytes());
    }

    private HomeworkFileResource wordPreviewResource(HomeworkAttachment attachment, String kind) {
        return wordPreviewResource(attachment.getStoragePath(), attachment.getOriginalName(), kind);
    }

    private HomeworkFileResource wordPreviewResource(String storagePath, String originalName, String kind) {
        Path path = Path.of(storagePath).toAbsolutePath().normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业附件文件不存在");
        }
        String body = extractWordText(path, kind);
        String html = """
                <!doctype html>
                <html lang="zh-CN">
                <head>
                  <meta charset="utf-8">
                  <style>
                    body{margin:0;padding:24px;font-family:Arial,'Microsoft YaHei',sans-serif;color:#202124;line-height:1.7;background:#fff}
                    h1{margin:0 0 18px;font-size:18px;line-height:1.4}
                    pre{white-space:pre-wrap;word-break:break-word;font:inherit}
                    .empty{color:#72767b}
                  </style>
                </head>
                <body><h1>%s</h1><pre>%s</pre></body>
                </html>
                """.formatted(
                        escapeHtml(originalName),
                        escapeHtml(StringUtils.hasText(body) ? body : "该 Word 文档暂无可提取文本，可下载后查看。")
                );
        byte[] bytes = html.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        return new HomeworkFileResource(new ByteArrayResource(bytes), originalName + ".html", "text/html;charset=UTF-8", bytes.length);
    }

    private String extractWordText(Path path, String kind) {
        try {
            if ("doc".equals(kind)) {
                try (InputStream inputStream = Files.newInputStream(path);
                     HWPFDocument document = new HWPFDocument(inputStream);
                     WordExtractor extractor = new WordExtractor(document)) {
                    return extractor.getText();
                }
            }
            try (InputStream inputStream = Files.newInputStream(path);
                 XWPFDocument document = new XWPFDocument(inputStream);
                 XWPFWordExtractor extractor = new XWPFWordExtractor(document)) {
                return extractor.getText();
            }
        } catch (Exception ignored) {
            if ("docx".equals(kind)) {
                return extractDocxXmlText(path);
            }
            return "";
        }
    }

    private String extractDocxXmlText(Path path) {
        try (ZipInputStream zipInputStream = new ZipInputStream(Files.newInputStream(path))) {
            ZipEntry entry;
            while ((entry = zipInputStream.getNextEntry()) != null) {
                if (!"word/document.xml".equals(entry.getName())) {
                    continue;
                }
                String xml = new String(zipInputStream.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
                return xml
                        .replaceAll("</w:p>", "\n")
                        .replaceAll("<[^>]+>", "")
                        .replace("&lt;", "<")
                        .replace("&gt;", ">")
                        .replace("&amp;", "&")
                        .replace("&quot;", "\"")
                        .replace("&apos;", "'")
                        .trim();
            }
        } catch (IOException ignored) {
            return "";
        }
        return "";
    }

    private HomeworkStatsVO buildStats(long studentCount, List<HomeworkSubmission> submissions) {
        long reviewed = submissions.stream().filter(item -> STATUS_REVIEWED.equals(item.getStatus())).count();
        long submitted = submissions.stream().filter(item -> STATUS_SUBMITTED.equals(item.getStatus()) || STATUS_REVIEWED.equals(item.getStatus()) || STATUS_RETURNED.equals(item.getStatus())).count();
        long unreviewed = submissions.stream().filter(item -> STATUS_SUBMITTED.equals(item.getStatus()) || STATUS_RETURNED.equals(item.getStatus())).count();
        long unsubmitted = Math.max(studentCount - submitted, 0);
        return new HomeworkStatsVO(studentCount, reviewed, unreviewed, unsubmitted, submitted);
    }

    private long countMembers(String courseId) {
        Long count = courseMemberMapper.selectCount(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId));
        return count == null ? 0 : count;
    }

    private BigDecimal homeworkTotalScore(CourseActivity activity) {
        return activity.getTotalScore() == null ? DEFAULT_TOTAL_SCORE : activity.getTotalScore();
    }

    private Path buildStoragePath(String courseId, String homeworkId, String submissionId, String fileName) {
        return Path.of(storageProperties.getUploadDir())
                .toAbsolutePath()
                .normalize()
                .resolve(courseId)
                .resolve(homeworkId)
                .resolve(submissionId)
                .resolve(fileName)
                .normalize();
    }

    private String sanitizeFileName(String fileName) {
        return fileName.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    private String fileKind(String fileName, String contentType) {
        String normalizedName = fileName == null ? "" : fileName.toLowerCase();
        String normalizedContentType = contentType == null ? "" : contentType.toLowerCase();
        if (normalizedName.endsWith(".svg") || "image/svg+xml".equals(normalizedContentType)) return "other";
        if (normalizedContentType.startsWith("image/")
                || normalizedName.endsWith(".png")
                || normalizedName.endsWith(".jpg")
                || normalizedName.endsWith(".jpeg")
                || normalizedName.endsWith(".gif")
                || normalizedName.endsWith(".webp")
                || normalizedName.endsWith(".bmp")) return "image";
        if (normalizedName.endsWith(".txt") || normalizedContentType.startsWith("text/plain")) return "text";
        if (normalizedName.endsWith(".pdf") || "application/pdf".equalsIgnoreCase(contentType)) return "pdf";
        if (normalizedName.endsWith(".docx")) return "docx";
        if (normalizedName.endsWith(".doc")) return "doc";
        if (normalizedName.endsWith(".zip") || "application/zip".equalsIgnoreCase(contentType)) return "zip";
        return "other";
    }

    private boolean isAllowedContentAttachment(String kind) {
        return "image".equals(kind)
                || "text".equals(kind)
                || "pdf".equals(kind)
                || "doc".equals(kind)
                || "docx".equals(kind)
                || "zip".equals(kind);
    }

    private String previewContentType(HomeworkAttachment attachment) {
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("image".equals(kind) || "text".equals(kind)) return downloadContentType(attachment);
        if ("pdf".equals(kind)) return "application/pdf";
        if ("doc".equals(kind)) return "application/msword";
        if ("docx".equals(kind)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        return downloadContentType(attachment);
    }

    private String downloadContentType(HomeworkAttachment attachment) {
        return StringUtils.hasText(attachment.getContentType()) ? attachment.getContentType() : "application/octet-stream";
    }

    private String previewContentType(HomeworkContentAttachment attachment) {
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("image".equals(kind) || "text".equals(kind)) return downloadContentType(attachment);
        if ("pdf".equals(kind)) return "application/pdf";
        if ("doc".equals(kind)) return "application/msword";
        if ("docx".equals(kind)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        return downloadContentType(attachment);
    }

    private String downloadContentType(HomeworkContentAttachment attachment) {
        return StringUtils.hasText(attachment.getContentType()) ? attachment.getContentType() : "application/octet-stream";
    }

    private String escapeHtml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private int countWords(String text) {
        String trimmed = text == null ? "" : text.trim();
        return trimmed.isEmpty() ? 0 : trimmed.length();
    }

    private void upsertGrade(String courseId, String homeworkId, HomeworkSubmission submission, LocalDateTime now) {
        HomeworkGrade homeworkGrade = homeworkGradeMapper.selectOne(new LambdaQueryWrapper<HomeworkGrade>()
                .eq(HomeworkGrade::getCourseId, courseId)
                .eq(HomeworkGrade::getStudentId, submission.getStudentId())
                .eq(HomeworkGrade::getType, TYPE_HOMEWORK)
                .eq(HomeworkGrade::getSourceId, homeworkId)
                .last("LIMIT 1"));
        if (homeworkGrade == null) {
            homeworkGrade = new HomeworkGrade();
            homeworkGrade.id = UUID.randomUUID().toString();
            homeworkGrade.courseId = courseId;
            homeworkGrade.studentId = submission.getStudentId();
            homeworkGrade.studentName = submission.getStudentName();
            homeworkGrade.type = TYPE_HOMEWORK;
            homeworkGrade.sourceId = homeworkId;
            homeworkGrade.createdAt = now;
        }
        homeworkGrade.score = submission.getScore();
        homeworkGrade.total = submission.getTotalScore();
        homeworkGrade.updatedAt = now;
        if (homeworkGradeMapper.selectById(homeworkGrade.id) == null) {
            homeworkGradeMapper.insert(homeworkGrade);
        } else {
            homeworkGradeMapper.updateById(homeworkGrade);
        }
    }

    private void deleteGrade(String courseId, String homeworkId, String studentId) {
        homeworkGradeMapper.delete(new LambdaQueryWrapper<HomeworkGrade>()
                .eq(HomeworkGrade::getCourseId, courseId)
                .eq(HomeworkGrade::getStudentId, studentId)
                .eq(HomeworkGrade::getType, TYPE_HOMEWORK)
                .eq(HomeworkGrade::getSourceId, homeworkId));
    }
}
