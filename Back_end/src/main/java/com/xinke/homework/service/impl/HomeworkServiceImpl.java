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
     * // todo 此处AI生成
     */
    public HomeworkDetailVO detail(String authorization, String courseId, String homeworkId) {
        // 解析当前登录用户，校验课程与作业是否存在，并获取请求者在课程中的成员身份
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember requester = requireMember(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);

        // 获取课程所有学生成员及其作业提交记录，并按学生ID建立索引映射
        List<CourseMember> studentMembers = listStudentMembers(course.getId());
        List<HomeworkSubmission> storedSubmissions = listStoredSubmissions(course.getId(), activity.getId());
        Map<String, HomeworkSubmission> byStudentId = new HashMap<>();
        for (HomeworkSubmission submission : storedSubmissions) {
            byStudentId.put(submission.getStudentId(), submission);
        }

        // 遍历所有学生，构建提交记录列表；教师可查看所有学生记录，学生只能看到自己的提交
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

        // 构建作业统计数据、课程概要信息以及作业内容附件列表
        HomeworkStatsVO stats = buildStats(studentMembers.size(), storedSubmissions);
        CourseDetailVO courseVO = CourseDetailVO.of(course, countMembers(course.getId()), requester.getPinned() != null && requester.getPinned() == 1);
        List<HomeworkAttachmentVO> assignmentAttachments = homeworkContentAttachmentMapper.selectList(new LambdaQueryWrapper<HomeworkContentAttachment>()
                        .eq(HomeworkContentAttachment::getCourseId, course.getId())
                        .eq(HomeworkContentAttachment::getHomeworkId, activity.getId())
                        .orderByAsc(HomeworkContentAttachment::getCreatedAt))
                .stream()
                .map(HomeworkAttachmentVO::ofContent)
                .toList();

        // 组装并返回完整的作业详情
        return new HomeworkDetailVO(courseVO, ActivityVO.from(activity), stats, rows, mySubmission, assignmentAttachments);
    }

    /**
     * 学生上传作业附件。
     * <p>
     * 验证当前用户的学生身份及作业有效性后，将文件保存到本地存储并持久化附件元数据。
     * 仅允许上传图片、文本、PDF、Word 或 ZIP 类型的文件。
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkAttachmentVO uploadAttachment(String authorization, String courseId, String homeworkId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "上传文件不能为空");
        }
        // 校验学生身份并获取课程、作业活动及提交记录
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireStudent(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        User student = getUser(authUser.getId());
        HomeworkSubmission submission = findOrCreateStudentSubmission(course.getId(), activity, student);

        LocalDateTime now = DateTimeUtils.now();
        String attachmentId = UUID.randomUUID().toString();
        String originalName = StringUtils.hasText(file.getOriginalFilename()) ? file.getOriginalFilename() : "homework-file";
        // 校验文件类型是否属于允许的类别
        if ("other".equals(fileKind(originalName, file.getContentType()))) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "仅支持上传图片、文本、PDF、Word 或 ZIP 作业文件");
        }
        String safeName = sanitizeFileName(originalName);
        Path targetPath = buildStoragePath(course.getId(), activity.getId(), submission.getId(), attachmentId + "-" + safeName);

        // 创建目录并将文件写入磁盘
        try {
            Files.createDirectories(targetPath.getParent());
            file.transferTo(targetPath);
        } catch (IOException exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "作业附件保存失败");
        }

        // 构建附件实体并持久化到数据库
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
     * 教师上传作业内容附件（如作业说明、参考资料等）
     * <p>校验文件类型后保存到磁盘，并在数据库中创建内容附件记录。</p>
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkAttachmentVO uploadContentAttachment(String authorization, String courseId, String homeworkId, MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "上传文件不能为空");
        }
        // 鉴权并校验教师身份，定位作业活动
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);

        // 生成唯一附件ID，校验文件类型，构建存储路径并写入磁盘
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

        // 持久化内容附件元数据并返回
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
     * <p>校验附件存在性后，将提交状态更新为已提交，并重置评分与批阅信息。</p>
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkSubmissionVO submit(String authorization, String courseId, String homeworkId, SubmitHomeworkRequest request) {
        // 鉴权并定位学生的作业提交记录
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireStudent(course.getId(), authUser.getId());
        CourseActivity activity = resolveHomeworkActivity(course.getId(), homeworkId);
        User student = getUser(authUser.getId());
        HomeworkSubmission submission = findOrCreateStudentSubmission(course.getId(), activity, student);

        // 校验附件是否已上传，并验证请求中的附件ID均属于当前提交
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

        // 更新提交状态、清空历史批阅信息，并持久化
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
     * 教师批阅作业提交
     * <p>校验提交状态与分数合法性后，更新批阅信息并同步成绩记录。</p>
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkSubmissionVO review(String authorization, String courseId, String homeworkId, String submissionId, ReviewHomeworkRequest request) {
        // 鉴权、校验教师身份，并定位作业提交记录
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

        // 校验分数合法性，更新批阅状态并持久化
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
        // 根据是否有分数，决定新增/更新或删除成绩记录
        if (score == null) {
            deleteGrade(course.getId(), activity.getId(), submission.getStudentId());
        } else {
            upsertGrade(course.getId(), activity.getId(), submission, now);
        }
        return toSubmissionVO(submission, userMapper.selectById(submission.getStudentId()));
    }

    /**
     * 教师退回作业提交
     * <p>将已提交的作业退回给学生，清空评分并删除成绩记录。</p>
     */
    @Transactional(rollbackFor = Exception.class)
    public HomeworkSubmissionVO returnSubmission(String authorization, String courseId, String homeworkId, String submissionId, ReturnHomeworkRequest request) {
        // 鉴权、校验教师身份，并定位作业提交记录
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

        // 更新状态为已退回，清空评分，删除成绩记录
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

    /**
     * 下载作业提交附件
     */
    public HomeworkFileResource downloadAttachment(String authorization, String courseId, String homeworkId, String submissionId, String attachmentId) {
        HomeworkAttachment attachment = resolveAttachmentForRead(authorization, courseId, homeworkId, submissionId, attachmentId);
        return fileResource(attachment, false);
    }

    /**
     * 在线预览作业提交附件
     * <p>ZIP 文件不支持预览；Word 文件转换为 HTML 后返回，其他文件直接返回在线资源。</p>
     */
    public HomeworkFileResource previewAttachment(String authorization, String courseId, String homeworkId, String submissionId, String attachmentId) {
        HomeworkAttachment attachment = resolveAttachmentForRead(authorization, courseId, homeworkId, submissionId, attachmentId);
        // 根据文件类型选择不同的预览策略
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
     * 教师删除作业
     * <p>软删除作业活动，并级联物理删除该作业下的所有提交、附件、内容附件和成绩记录。</p>
     */
    @Transactional(rollbackFor = Exception.class)
    public SuccessVO deleteHomework(String authorization, String courseId, String homeworkId) {
        // 鉴权、校验教师身份，软删除作业活动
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

        // 级联删除该作业下的提交、附件、内容附件和成绩记录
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

    /**
     * 下载作业内容附件
     *
     * @param authorization 用户认证令牌
     */
    public HomeworkFileResource downloadContentAttachment(String authorization, String courseId, String homeworkId, String attachmentId) {
        HomeworkContentAttachment attachment = resolveContentAttachmentForRead(authorization, courseId, homeworkId, attachmentId);
        return fileResource(attachment, false);
    }

    /**
     * 在线预览作业内容附件
     * <p>ZIP 文件不支持预览；Word 文件转换为 HTML 后返回，其他文件直接返回在线资源。</p>
     */
    public HomeworkFileResource previewContentAttachment(String authorization, String courseId, String homeworkId, String attachmentId) {
        HomeworkContentAttachment attachment = resolveContentAttachmentForRead(authorization, courseId, homeworkId, attachmentId);
        // 根据文件类型选择不同的预览策略
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("zip".equals(kind)) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "压缩包不支持在线预览，请下载后查看");
        }
        if ("doc".equals(kind) || "docx".equals(kind)) {
            return wordPreviewResource(attachment.getStoragePath(), attachment.getOriginalName(), kind);
        }
        return fileResource(attachment, true);
    }

    /**
     * 根据ID查找并校验课程是否存在且未被删除
     */
    private Course resolveCourse(String courseId) {
        Course course = courseMapper.selectById(courseId);
        if (course == null || course.getDeleted() == null || course.getDeleted() == 1) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "课程不存在");
        }
        return course;
    }

    /**
     * 根据课程ID和作业ID查找未删除的作业活动
     */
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

    /**
     * 校验用户是否为课程成员，不存在则抛出异常
     */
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

    /**
     * 校验用户是否为课程教师
     */
    private void requireTeacher(String courseId, String userId) {
        CourseMember member = requireMember(courseId, userId);
        if (!ROLE_TEACHER.equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有课程教师可以操作");
        }
    }

    /**
     * 校验用户是否为课程学生
     */
    private void requireStudent(String courseId, String userId) {
        CourseMember member = requireMember(courseId, userId);
        if (!ROLE_STUDENT.equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有课程学生可以提交作业");
        }
    }

    /**
     * 根据ID获取有效用户，不存在或已禁用则抛出异常
     */
    private User getUser(String userId) {
        User user = userMapper.selectById(userId);
        if (user == null || user.getDeleted() == null || user.getDeleted() == 1) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED, "用户不存在或已禁用");
        }
        return user;
    }

    /**
     * 获取课程下所有学生成员，按加入时间升序排列
     */
    private List<CourseMember> listStudentMembers(String courseId) {
        return courseMemberMapper.selectList(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId)
                .eq(CourseMember::getRole, ROLE_STUDENT)
                .orderByAsc(CourseMember::getJoinedAt));
    }

    /**
     * 获取指定作业的所有提交记录，按提交时间和更新时间降序排列
     */
    private List<HomeworkSubmission> listStoredSubmissions(String courseId, String homeworkId) {
        return homeworkSubmissionMapper.selectList(new LambdaQueryWrapper<HomeworkSubmission>()
                .eq(HomeworkSubmission::getCourseId, courseId)
                .eq(HomeworkSubmission::getHomeworkId, homeworkId)
                .orderByDesc(HomeworkSubmission::getSubmittedAt)
                .orderByDesc(HomeworkSubmission::getUpdatedAt));
    }

    /**
     * 查找学生的作业提交记录，若不存在则自动创建一条草稿状态的记录
     */
    private HomeworkSubmission findOrCreateStudentSubmission(String courseId, CourseActivity activity, User student) {
        // 先查询是否已有提交记录，有则更新学生姓名并返回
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

        // 不存在则创建新的草稿状态提交记录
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

    /**
     * 构建一条未提交状态的占位提交记录，用于在详情列表中展示尚未提交的学生
     */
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

    /**
     * 将作业提交实体转换为视图对象，包含附件列表和学生头像
     */
    private HomeworkSubmissionVO toSubmissionVO(HomeworkSubmission submission, User student) {
        List<HomeworkAttachmentVO> attachments = homeworkAttachmentMapper.selectList(new LambdaQueryWrapper<HomeworkAttachment>()
                        .eq(HomeworkAttachment::getSubmissionId, submission.getId())
                        .orderByAsc(HomeworkAttachment::getCreatedAt))
                .stream()
                .map(HomeworkAttachmentVO::of)
                .toList();
        return HomeworkSubmissionVO.of(submission, student == null ? null : student.getAvatar(), attachments);
    }

    /**
     * 解析并校验作业提交附件的读取权限
     * <p>仅教师或提交者本人有权查看附件。</p>
     */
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

    /**
     * 解析并校验作业内容附件的读取权限
     * <p>仅课程成员可查看内容附件。</p>
     */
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

    /**
     * 将作业附件转换为文件资源，支持下载和预览两种模式
     */
    private HomeworkFileResource fileResource(HomeworkAttachment attachment, boolean inline) {
        Path path = Path.of(attachment.getStoragePath()).toAbsolutePath().normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业附件文件不存在");
        }
        Resource resource = new FileSystemResource(path);
        String contentType = inline ? previewContentType(attachment) : downloadContentType(attachment);
        return new HomeworkFileResource(resource, attachment.getOriginalName(), contentType, attachment.getSizeBytes() == null ? 0L : attachment.getSizeBytes());
    }

    /**
     * 将作业内容附件转换为文件资源，支持下载和预览两种模式
     */
    private HomeworkFileResource fileResource(HomeworkContentAttachment attachment, boolean inline) {
        Path path = Path.of(attachment.getStoragePath()).toAbsolutePath().normalize();
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "作业内容附件文件不存在");
        }
        Resource resource = new FileSystemResource(path);
        String contentType = inline ? previewContentType(attachment) : downloadContentType(attachment);
        return new HomeworkFileResource(resource, attachment.getOriginalName(), contentType, attachment.getSizeBytes() == null ? 0L : attachment.getSizeBytes());
    }

    /**
     * 将 Word 附件转换为 HTML 预览资源
     */
    private HomeworkFileResource wordPreviewResource(HomeworkAttachment attachment, String kind) {
        return wordPreviewResource(attachment.getStoragePath(), attachment.getOriginalName(), kind);
    }

    /**
     * 根据存储路径读取 Word 文件并生成 HTML 预览页面
     */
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

    /**
     * 从 Word 文件中提取纯文本内容，支持 doc 和 docx 格式
     */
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

    /**
     * 从 docx 文件的 XML 内容中提取纯文本（降级方案）
     */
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

    /**
     * 根据学生人数和提交记录计算作业统计数据
     */
    private HomeworkStatsVO buildStats(long studentCount, List<HomeworkSubmission> submissions) {
        long reviewed = submissions.stream().filter(item -> STATUS_REVIEWED.equals(item.getStatus())).count();
        long submitted = submissions.stream().filter(item -> STATUS_SUBMITTED.equals(item.getStatus()) || STATUS_REVIEWED.equals(item.getStatus()) || STATUS_RETURNED.equals(item.getStatus())).count();
        long unreviewed = submissions.stream().filter(item -> STATUS_SUBMITTED.equals(item.getStatus()) || STATUS_RETURNED.equals(item.getStatus())).count();
        long unsubmitted = Math.max(studentCount - submitted, 0);
        return new HomeworkStatsVO(studentCount, reviewed, unreviewed, unsubmitted, submitted);
    }

    /**
     * 统计课程成员总数
     */
    private long countMembers(String courseId) {
        Long count = courseMemberMapper.selectCount(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId));
        return count == null ? 0 : count;
    }

    /**
     * 获取作业的满分值，若未设置则返回默认满分
     */
    private BigDecimal homeworkTotalScore(CourseActivity activity) {
        return activity.getTotalScore() == null ? DEFAULT_TOTAL_SCORE : activity.getTotalScore();
    }

    /**
     * 构建附件存储路径，按课程/作业/提交分层组织
     */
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

    /**
     * 对文件名进行安全处理，替换非法字符为下划线
     */
    private String sanitizeFileName(String fileName) {
        return fileName.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    /**
     * 根据文件名和 Content-Type 判断文件类型分类
     */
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

    /**
     * 判断文件类型是否属于允许上传的内容附件类型
     */
    private boolean isAllowedContentAttachment(String kind) {
        return "image".equals(kind)
                || "text".equals(kind)
                || "pdf".equals(kind)
                || "doc".equals(kind)
                || "docx".equals(kind)
                || "zip".equals(kind);
    }

    /**
     * 根据附件类型确定在线预览时的 Content-Type
     */
    private String previewContentType(HomeworkAttachment attachment) {
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("image".equals(kind) || "text".equals(kind)) return downloadContentType(attachment);
        if ("pdf".equals(kind)) return "application/pdf";
        if ("doc".equals(kind)) return "application/msword";
        if ("docx".equals(kind)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        return downloadContentType(attachment);
    }

    /**
     * 获取作业附件下载时的 Content-Type
     */
    private String downloadContentType(HomeworkAttachment attachment) {
        return StringUtils.hasText(attachment.getContentType()) ? attachment.getContentType() : "application/octet-stream";
    }

    /**
     * 根据内容附件类型确定在线预览时的 Content-Type
     */
    private String previewContentType(HomeworkContentAttachment attachment) {
        String kind = fileKind(attachment.getOriginalName(), attachment.getContentType());
        if ("image".equals(kind) || "text".equals(kind)) return downloadContentType(attachment);
        if ("pdf".equals(kind)) return "application/pdf";
        if ("doc".equals(kind)) return "application/msword";
        if ("docx".equals(kind)) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        return downloadContentType(attachment);
    }

    /**
     * 获取内容附件下载时的 Content-Type
     */
    private String downloadContentType(HomeworkContentAttachment attachment) {
        return StringUtils.hasText(attachment.getContentType()) ? attachment.getContentType() : "application/octet-stream";
    }

    /**
     * 对字符串进行 HTML 实体转义，防止 XSS 注入
     */
    private String escapeHtml(String value) {
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    /**
     * 统计文本字数（按字符长度计算）
     */
    private int countWords(String text) {
        String trimmed = text == null ? "" : text.trim();
        return trimmed.isEmpty() ? 0 : trimmed.length();
    }

    /**
     * 新增或更新作业成绩记录
     * <p>查找已有成绩记录，不存在则创建新记录，存在则更新分数。</p>
     * @param now        当前时间
     */
    private void upsertGrade(String courseId, String homeworkId, HomeworkSubmission submission, LocalDateTime now) {
        // 查找已有成绩记录，不存在则初始化新记录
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
        // 更新分数并执行插入或更新
        homeworkGrade.score = submission.getScore();
        homeworkGrade.total = submission.getTotalScore();
        homeworkGrade.updatedAt = now;
        if (homeworkGradeMapper.selectById(homeworkGrade.id) == null) {
            homeworkGradeMapper.insert(homeworkGrade);
        } else {
            homeworkGradeMapper.updateById(homeworkGrade);
        }
    }

    /**
     * 删除指定学生的作业成绩记录
     */
    private void deleteGrade(String courseId, String homeworkId, String studentId) {
        homeworkGradeMapper.delete(new LambdaQueryWrapper<HomeworkGrade>()
                .eq(HomeworkGrade::getCourseId, courseId)
                .eq(HomeworkGrade::getStudentId, studentId)
                .eq(HomeworkGrade::getType, TYPE_HOMEWORK)
                .eq(HomeworkGrade::getSourceId, homeworkId));
    }
}
