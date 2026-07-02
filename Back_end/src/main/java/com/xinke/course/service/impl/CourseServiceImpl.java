package com.xinke.course.service.impl;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.response.PageResponse;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.common.vo.IdVO;
import com.xinke.common.vo.SuccessVO;
import com.xinke.course.dto.AddChapterRequest;
import com.xinke.course.dto.AddContentRequest;
import com.xinke.course.dto.AddMaterialLinkRequest;
import com.xinke.course.dto.CreateCourseRequest;
import com.xinke.course.dto.JoinCourseRequest;
import com.xinke.course.dto.PinCourseRequest;
import com.xinke.course.dto.SortMaterialActivitiesRequest;
import com.xinke.course.dto.SortCoursesRequest;
import com.xinke.course.dto.TopicCommentRequest;
import com.xinke.course.dto.UpdateCourseRequest;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseActivity;
import com.xinke.course.entity.CourseCalendarEvent;
import com.xinke.homework.entity.HomeworkSubmission;
import com.xinke.homework.mapper.HomeworkSubmissionMapper;
import com.xinke.course.entity.CourseChapter;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.entity.CoursePackage;
import com.xinke.course.entity.TopicComment;
import com.xinke.course.mapper.CourseActivityMapper;
import com.xinke.course.mapper.CourseCalendarEventMapper;
import com.xinke.course.mapper.CourseChapterMapper;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import com.xinke.course.mapper.CoursePackageMapper;
import com.xinke.course.mapper.TopicCommentMapper;
import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CalendarEventVO;
import com.xinke.course.vo.ChapterVO;
import com.xinke.course.vo.CourseDetailVO;
import com.xinke.course.vo.CourseMaterialFileResource;
import com.xinke.course.vo.CoursePackageVO;
import com.xinke.course.vo.CourseVO;
import com.xinke.course.vo.JoinCourseVO;
import com.xinke.course.vo.MemberVO;
import com.xinke.course.vo.TopicCommentVO;
import com.xinke.course.vo.TopicDetailVO;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.URISyntaxException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

@Service
public class CourseServiceImpl {

    private static final String ACTIVE = "active";
    private static final String ARCHIVED = "archived";
    private static final String CLOSED = "closed";
    private static final String ROLE_TEACHER = "teacher";
    private static final String ROLE_STUDENT = "student";
    private static final String TYPE_TOPIC = "topic";
    private static final String TYPE_MATERIAL = "material";
    private static final String MATERIAL_STATUS_DRAFT = "draft";
    private static final String MATERIAL_STATUS_PUBLISHED = "published";
    private static final String MATERIAL_UPLOAD_DIR = "uploads/materials";
    private static final String JOIN_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final String DISABLED_JOIN_CODE_PREFIX = "~";

    private final AuthTokenService authTokenService;
    private final UserMapper userMapper;
    private final CourseMapper courseMapper;
    private final CourseMemberMapper courseMemberMapper;
    private final CourseChapterMapper courseChapterMapper;
    private final CourseActivityMapper courseActivityMapper;
    private final CourseCalendarEventMapper courseCalendarEventMapper;
    private final CoursePackageMapper coursePackageMapper;
    private final TopicCommentMapper topicCommentMapper;
    private final HomeworkSubmissionMapper homeworkSubmissionMapper;
    private final SecureRandom secureRandom = new SecureRandom();
    private final ObjectMapper objectMapper = new ObjectMapper();

    public CourseServiceImpl(
            AuthTokenService authTokenService,
            UserMapper userMapper,
            CourseMapper courseMapper,
            CourseMemberMapper courseMemberMapper,
            CourseChapterMapper courseChapterMapper,
            CourseActivityMapper courseActivityMapper,
            CourseCalendarEventMapper courseCalendarEventMapper,
            CoursePackageMapper coursePackageMapper,
            TopicCommentMapper topicCommentMapper,
            HomeworkSubmissionMapper homeworkSubmissionMapper
    ) {
        this.authTokenService = authTokenService;
        this.userMapper = userMapper;
        this.courseMapper = courseMapper;
        this.courseMemberMapper = courseMemberMapper;
        this.courseChapterMapper = courseChapterMapper;
        this.courseActivityMapper = courseActivityMapper;
        this.courseCalendarEventMapper = courseCalendarEventMapper;
        this.coursePackageMapper = coursePackageMapper;
        this.topicCommentMapper = topicCommentMapper;
        this.homeworkSubmissionMapper = homeworkSubmissionMapper;
    }

    @Transactional(rollbackFor = Exception.class)
    public CourseVO createCourse(String authorization, CreateCourseRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        if (!ROLE_TEACHER.equals(authUser.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有教师可以创建课程");
        }
        User teacher = getUser(authUser.getId());
        LocalDateTime now = DateTimeUtils.now();
        Course course = new Course();
        course.setId(UUID.randomUUID().toString());
        course.setName(request.name());
        course.setClassInfo(request.classInfo());
        course.setJoinCode(generateJoinCode());
        course.setInstructorId(teacher.getId());
        course.setInstructorName(teacher.getName());
        course.setSemester(request.semester());
        course.setType(request.type());
        course.setStatus(ACTIVE);
        course.setDescription(request.description());
        course.setDeleted(0);
        course.setCreatedAt(now);
        course.setUpdatedAt(now);
        courseMapper.insert(course);

        CourseMember member = newMember(course.getId(), teacher.getId(), ROLE_TEACHER, now);
        courseMemberMapper.insert(member);
        return CourseVO.of(course, 1, false);
    }

    @Transactional(rollbackFor = Exception.class)
    public JoinCourseVO joinCourse(String authorization, JoinCourseRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = courseMapper.selectOne(new LambdaQueryWrapper<Course>()
                .eq(Course::getDeleted, 0)
                .eq(Course::getStatus, ACTIVE)
                .eq(Course::getJoinCode, request.joinCode())
                .last("LIMIT 1"));
        if (course == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "课程不存在");
        }
        if (isJoinCodeDisabled(course.getJoinCode())) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "课程加课码已停用");
        }
        LocalDateTime now = DateTimeUtils.now();
        CourseMember existing = findMember(course.getId(), authUser.getId());
        if (existing != null) {
            if (existing.getArchived() != null && existing.getArchived() == 1) {
                existing.setArchived(0);
                existing.setPinned(0);
                existing.setUpdatedAt(now);
                courseMemberMapper.updateById(existing);
                return new JoinCourseVO(
                        CourseVO.of(course, countMembers(course.getId()), false, existing.getRole()),
                        existing.getRole()
                );
            }
            throw new BusinessException(ResponseCode.CONFLICT, "已加入该课程");
        }
        CourseMember inactiveMember = findMemberIncludingDeleted(course.getId(), authUser.getId());
        if (inactiveMember != null) {
            inactiveMember.setRole(ROLE_STUDENT);
            inactiveMember.setPinned(0);
            inactiveMember.setArchived(0);
            inactiveMember.setDisplayOrder(0);
            inactiveMember.setJoinedAt(now);
            inactiveMember.setDeleted(0);
            inactiveMember.setUpdatedAt(now);
            courseMemberMapper.updateById(inactiveMember);
        } else {
            courseMemberMapper.insert(newMember(course.getId(), authUser.getId(), ROLE_STUDENT, now));
        }
        return new JoinCourseVO(CourseVO.of(course, countMembers(course.getId()), false, ROLE_STUDENT), ROLE_STUDENT);
    }

    public PageResponse<CourseVO> listTeachingCourses(String authorization, int page, int pageSize, String search) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return listByMembership(authUser.getId(), ROLE_TEACHER, ACTIVE, false, false, page, pageSize, search);
    }

    public PageResponse<CourseVO> listLearningCourses(String authorization, int page, int pageSize, String search) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return listByMembership(authUser.getId(), ROLE_STUDENT, ACTIVE, false, false, page, pageSize, search);
    }

    public PageResponse<CourseVO> listPinnedCourses(String authorization, int page, int pageSize, String search) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return listByMembership(authUser.getId(), null, ACTIVE, true, false, page, pageSize, search);
    }

    public PageResponse<CourseVO> listArchivedCourses(String authorization, int page, int pageSize, String search) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        return listByMembership(authUser.getId(), null, null, false, true, page, pageSize, search);
    }

    public CourseDetailVO getCourseDetail(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        return CourseDetailVO.of(course, countMembers(course.getId()), member.getPinned() != null && member.getPinned() == 1);
    }

    @Transactional(rollbackFor = Exception.class)
    public CourseVO updateCourse(String authorization, String courseId, UpdateCourseRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        if (StringUtils.hasText(request.name())) {
            course.setName(request.name());
        }
        if (request.classInfo() != null) {
            course.setClassInfo(request.classInfo());
        }
        if (StringUtils.hasText(request.semester())) {
            course.setSemester(request.semester());
        }
        if (StringUtils.hasText(request.type())) {
            course.setType(request.type());
        }
        if (StringUtils.hasText(request.status())) {
            course.setStatus(request.status());
        }
        if (request.description() != null) {
            course.setDescription(request.description());
        }
        if (request.schedule() != null) {
            course.setSchedule(request.schedule());
        }
        course.setUpdatedAt(DateTimeUtils.now());
        courseMapper.updateById(course);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        return CourseVO.of(course, countMembers(course.getId()), member.getPinned() != null && member.getPinned() == 1);
    }

    @Transactional(rollbackFor = Exception.class)
    public CourseVO disableJoinCode(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        course.setJoinCode(generateDisabledJoinCode());
        course.setUpdatedAt(DateTimeUtils.now());
        courseMapper.updateById(course);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        return CourseVO.of(course, countMembers(course.getId()), member.getPinned() != null && member.getPinned() == 1);
    }

    @Transactional(rollbackFor = Exception.class)
    public CourseVO resetJoinCode(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        course.setJoinCode(generateJoinCode());
        course.setUpdatedAt(DateTimeUtils.now());
        courseMapper.updateById(course);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        return CourseVO.of(course, countMembers(course.getId()), member.getPinned() != null && member.getPinned() == 1);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO togglePin(String authorization, String courseId, PinCourseRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        member.setPinned(Boolean.TRUE.equals(request.pinned()) ? 1 : 0);
        member.setUpdatedAt(DateTimeUtils.now());
        courseMemberMapper.updateById(member);
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO closeCourse(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        course.setStatus(CLOSED);
        course.setUpdatedAt(DateTimeUtils.now());
        courseMapper.updateById(course);
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO archiveCourse(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        member.setArchived(1);
        member.setPinned(0);
        member.setUpdatedAt(DateTimeUtils.now());
        courseMemberMapper.updateById(member);
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO restoreCourse(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        member.setArchived(0);
        member.setUpdatedAt(DateTimeUtils.now());
        courseMemberMapper.updateById(member);
        if (ROLE_TEACHER.equals(member.getRole()) && ARCHIVED.equals(course.getStatus())) {
            course.setStatus(ACTIVE);
            course.setUpdatedAt(DateTimeUtils.now());
            courseMapper.updateById(course);
        }
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO leaveCourse(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        if (ROLE_TEACHER.equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "教师不能通过退课退出自己的课程");
        }
        LocalDateTime now = DateTimeUtils.now();
        member.setPinned(0);
        member.setArchived(0);
        member.setDeleted(1);
        member.setUpdatedAt(now);
        courseMemberMapper.updateById(member);
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO deleteCourse(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        LocalDateTime now = DateTimeUtils.now();
        course.setDeleted(1);
        course.setUpdatedAt(now);
        courseMapper.updateById(course);
        courseMemberMapper.update(null, new LambdaUpdateWrapper<CourseMember>()
                .set(CourseMember::getDeleted, 1)
                .set(CourseMember::getUpdatedAt, now)
                .eq(CourseMember::getCourseId, course.getId()));
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public CourseVO copyCourse(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course source = resolveCourse(courseId);
        requireTeacher(source.getId(), authUser.getId());
        User teacher = getUser(authUser.getId());
        LocalDateTime now = DateTimeUtils.now();

        Course target = new Course();
        target.setId(UUID.randomUUID().toString());
        target.setName(source.getName() + "（副本）");
        target.setClassInfo(source.getClassInfo());
        target.setJoinCode(generateJoinCode());
        target.setInstructorId(teacher.getId());
        target.setInstructorName(teacher.getName());
        target.setSemester(source.getSemester());
        target.setType(source.getType());
        target.setStatus(ACTIVE);
        target.setDescription(source.getDescription());
        target.setSchedule(source.getSchedule());
        target.setDeleted(0);
        target.setCreatedAt(now);
        target.setUpdatedAt(now);
        courseMapper.insert(target);

        courseMemberMapper.insert(newMember(target.getId(), teacher.getId(), ROLE_TEACHER, now));
        Map<String, String> copiedChapterIds = copyChapters(source.getId(), target.getId(), now);
        copyActivities(source.getId(), target.getId(), copiedChapterIds, now);
        copyCalendarEvents(source.getId(), target.getId(), now);
        return CourseVO.of(target, 1, false);
    }

    public List<MemberVO> listMembers(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        List<CourseMember> members = courseMemberMapper.selectList(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, course.getId())
                .orderByAsc(CourseMember::getJoinedAt));
        return members.stream().map(member -> {
            User user = userMapper.selectById(member.getUserId());
            String name = user == null ? "" : user.getName();
            String avatar = user == null ? null : user.getAvatar();
            String account = user == null ? null : user.getAccount();
            return new MemberVO(member.getUserId(), name, member.getRole(), avatar, member.getJoinedAt(), account, null, null, null);
        }).toList();
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO sortCourses(String authorization, SortCoursesRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        if (request.courseIds() == null || request.courseIds().isEmpty()) {
            return new SuccessVO(true);
        }
        int order = 1;
        for (String rawCourseId : request.courseIds()) {
            Course course = resolveCourse(rawCourseId);
            courseMemberMapper.update(null, new LambdaUpdateWrapper<CourseMember>()
                    .set(CourseMember::getDisplayOrder, order++)
                    .set(CourseMember::getUpdatedAt, DateTimeUtils.now())
                    .eq(CourseMember::getDeleted, 0)
                    .eq(CourseMember::getCourseId, course.getId())
                    .eq(CourseMember::getUserId, authUser.getId()));
        }
        return new SuccessVO(true);
    }

    public List<ActivityVO> listActivities(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        List<CourseActivity> activities = courseActivityMapper.selectList(new LambdaQueryWrapper<CourseActivity>()
                        .eq(CourseActivity::getDeleted, 0)
                        .eq(CourseActivity::getCourseId, course.getId())
                        .orderByAsc(CourseActivity::getDisplayOrder)
                        .orderByDesc(CourseActivity::getCreatedAt));
        List<CourseActivity> visibleActivities = activities.stream()
                .filter(activity -> !ROLE_STUDENT.equals(member.getRole()) || isStudentVisibleActivity(activity))
                .toList();

        List<String> homeworkIds = visibleActivities.stream()
                .filter(activity -> "homework".equals(activity.getType()))
                .map(CourseActivity::getId)
                .toList();

        if (homeworkIds.isEmpty()) {
            return visibleActivities.stream().map(ActivityVO::from).toList();
        }

        Long studentCount = courseMemberMapper.selectCount(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getCourseId, course.getId())
                .eq(CourseMember::getRole, ROLE_STUDENT)
                .eq(CourseMember::getDeleted, 0));
        int totalStudents = studentCount != null ? studentCount.intValue() : 0;

        List<HomeworkSubmission> submissions = homeworkSubmissionMapper.selectList(
                new LambdaQueryWrapper<HomeworkSubmission>()
                        .eq(HomeworkSubmission::getCourseId, course.getId())
                        .in(HomeworkSubmission::getHomeworkId, homeworkIds));

        Map<String, int[]> statsByHomework = new HashMap<>();
        for (HomeworkSubmission submission : submissions) {
            String status = submission.getStatus();
            if (status == null) continue;
            int[] counts = statsByHomework.computeIfAbsent(submission.getHomeworkId(), k -> new int[2]);
            if ("reviewed".equals(status)) {
                counts[0]++;
            } else if ("submitted".equals(status) || "returned".equals(status)) {
                counts[1]++;
            }
        }

        return visibleActivities.stream()
                .map(activity -> {
                    if (!"homework".equals(activity.getType())) {
                        return ActivityVO.from(activity);
                    }
                    int[] counts = statsByHomework.getOrDefault(activity.getId(), new int[]{0, 0});
                    int graded = counts[0];
                    int ungraded = counts[1];
                    int unsubmitted = Math.max(0, totalStudents - graded - ungraded);
                    return ActivityVO.fromWithStats(activity, graded, ungraded, unsubmitted);
                })
                .toList();
    }

    public List<ChapterVO> listChapters(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        return courseChapterMapper.selectList(new LambdaQueryWrapper<CourseChapter>()
                        .eq(CourseChapter::getDeleted, 0)
                        .eq(CourseChapter::getCourseId, course.getId())
                        .orderByAsc(CourseChapter::getDisplayOrder)
                        .orderByAsc(CourseChapter::getCreatedAt))
                .stream()
                .map(ChapterVO::from)
                .toList();
    }

    @Transactional(rollbackFor = Exception.class)
    public IdVO addChapter(String authorization, String courseId, AddChapterRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        LocalDateTime now = DateTimeUtils.now();
        CourseChapter chapter = new CourseChapter();
        chapter.setId(UUID.randomUUID().toString());
        chapter.setCourseId(course.getId());
        chapter.setTitle(request.title());
        chapter.setDisplayOrder(nextChapterOrder(course.getId()));
        chapter.setDeleted(0);
        chapter.setCreatedAt(now);
        chapter.setUpdatedAt(now);
        courseChapterMapper.insert(chapter);
        return new IdVO(chapter.getId());
    }

    @Transactional(rollbackFor = Exception.class)
    public IdVO addContent(String authorization, String courseId, AddContentRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        requireChapterExists(course, request.chapterId());
        LocalDateTime now = DateTimeUtils.now();
        CourseActivity activity = new CourseActivity();
        activity.setId(UUID.randomUUID().toString());
        activity.setCourseId(course.getId());
        activity.setChapterId(StringUtils.hasText(request.chapterId()) ? request.chapterId() : null);
        activity.setTitle(request.title());
        activity.setType(request.type());
        activity.setContent(request.content());
        if ("homework".equals(request.type())) {
            activity.setDeadline(request.deadline());
            activity.setAssignmentType(StringUtils.hasText(request.assignmentType()) ? request.assignmentType() : "个人作业");
            activity.setTotalScore(request.totalScore() == null ? BigDecimal.valueOf(100) : request.totalScore());
            activity.setStatus(StringUtils.hasText(request.status()) ? request.status() : "进行中");
        } else if (TYPE_MATERIAL.equals(request.type())) {
            activity.setStatus(normalizeMaterialStatus(request.status()));
        }
        activity.setDisplayOrder(nextActivityOrder(course.getId()));
        activity.setDeleted(0);
        activity.setCreatedAt(now);
        activity.setUpdatedAt(now);
        courseActivityMapper.insert(activity);
        return new IdVO(activity.getId());
    }

    public TopicDetailVO getTopicDetail(String authorization, String courseId, String topicId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        CourseActivity topic = resolveTopicActivity(course.getId(), topicId);
        return new TopicDetailVO(
                CourseDetailVO.of(course, countMembers(course.getId()), member.getPinned() != null && member.getPinned() == 1),
                ActivityVO.from(topic),
                listTopicComments(authorization, course.getId(), topic.getId())
        );
    }

    public List<TopicCommentVO> listTopicComments(String authorization, String courseId, String topicId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        CourseActivity topic = resolveTopicActivity(course.getId(), topicId);
        return topicCommentMapper.selectList(new LambdaQueryWrapper<TopicComment>()
                        .eq(TopicComment::getDeleted, 0)
                        .eq(TopicComment::getCourseId, course.getId())
                        .eq(TopicComment::getTopicId, topic.getId())
                        .orderByAsc(TopicComment::getCreatedAt))
                .stream()
                .map(TopicCommentVO::from)
                .toList();
    }

    @Transactional(rollbackFor = Exception.class)
    public TopicCommentVO addTopicComment(String authorization, String courseId, String topicId, TopicCommentRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        CourseActivity topic = resolveTopicActivity(course.getId(), topicId);
        User user = getUser(authUser.getId());
        LocalDateTime now = DateTimeUtils.now();
        TopicComment comment = new TopicComment();
        comment.setId(UUID.randomUUID().toString());
        comment.setCourseId(course.getId());
        comment.setTopicId(topic.getId());
        comment.setUserId(user.getId());
        comment.setUserName(user.getName());
        comment.setContent(request.content());
        comment.setRealName(Boolean.FALSE.equals(request.realName()) ? 0 : 1);
        comment.setDeleted(0);
        comment.setCreatedAt(now);
        comment.setUpdatedAt(now);
        topicCommentMapper.insert(comment);
        return TopicCommentVO.from(comment);
    }

    public List<TopicCommentVO> listMaterialComments(String authorization, String courseId, String activityId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        CourseActivity material = resolveMaterialActivity(course.getId(), activityId);
        if (ROLE_STUDENT.equals(member.getRole()) && !isPublishedMaterial(material)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料不存在");
        }
        return topicCommentMapper.selectList(new LambdaQueryWrapper<TopicComment>()
                        .eq(TopicComment::getDeleted, 0)
                        .eq(TopicComment::getCourseId, course.getId())
                        .eq(TopicComment::getTopicId, material.getId())
                        .orderByAsc(TopicComment::getCreatedAt))
                .stream()
                .map(TopicCommentVO::from)
                .toList();
    }

    @Transactional(rollbackFor = Exception.class)
    public TopicCommentVO addMaterialComment(String authorization, String courseId, String activityId, TopicCommentRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        CourseActivity material = resolveMaterialActivity(course.getId(), activityId);
        if (ROLE_STUDENT.equals(member.getRole()) && !isPublishedMaterial(material)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料不存在");
        }
        User user = getUser(authUser.getId());
        LocalDateTime now = DateTimeUtils.now();
        TopicComment comment = new TopicComment();
        comment.setId(UUID.randomUUID().toString());
        comment.setCourseId(course.getId());
        comment.setTopicId(material.getId());
        comment.setUserId(user.getId());
        comment.setUserName(user.getName());
        comment.setContent(request.content());
        comment.setRealName(1);
        comment.setDeleted(0);
        comment.setCreatedAt(now);
        comment.setUpdatedAt(now);
        topicCommentMapper.insert(comment);
        return TopicCommentVO.from(comment);
    }

    @Transactional(rollbackFor = Exception.class)
    public IdVO addMaterialLink(String authorization, String courseId, AddMaterialLinkRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        requireChapterExists(course, request.chapterId());
        String url = normalizeExternalUrl(request.url());

        String activityId = UUID.randomUUID().toString();
        Map<String, Object> content = materialBaseContent("link", request.stage(), request.materialType(), request.copyright(), request.category());
        content.put("url", url);

        CourseActivity activity = newMaterialActivity(
                course.getId(),
                activityId,
                request.chapterId(),
                request.title(),
                content,
                Boolean.TRUE.equals(request.publish())
        );
        courseActivityMapper.insert(activity);
        return new IdVO(activity.getId());
    }

    @Transactional(rollbackFor = Exception.class)
    public IdVO uploadMaterial(
            String authorization,
            String courseId,
            MultipartFile file,
            String title,
            String chapterId,
            String stage,
            String materialType,
            String copyright,
            String category,
            Boolean publish
    ) {
        if (file == null || file.isEmpty()) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "上传文件不能为空");
        }
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        requireChapterExists(course, chapterId);

        String activityId = UUID.randomUUID().toString();
        String originalName = StringUtils.hasText(file.getOriginalFilename()) ? file.getOriginalFilename() : "material-file";
        String kind = materialFileKind(originalName, file.getContentType());
        if ("other".equals(kind)) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "仅支持上传图片、文本、PDF、Office 或 ZIP 资料文件");
        }
        String storedName = activityId + "-" + sanitizeFileName(originalName);
        Path targetPath = buildMaterialStoragePath(course.getId(), activityId, storedName);

        try {
            Files.createDirectories(targetPath.getParent());
            file.transferTo(targetPath);
        } catch (IOException exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "资料文件保存失败");
        }

        Map<String, Object> content = materialBaseContent("file", stage, materialType, copyright, category);
        content.put("fileName", originalName);
        content.put("storedName", storedName);
        content.put("contentType", file.getContentType());
        content.put("sizeBytes", file.getSize());
        content.put("fileKind", kind);
        content.put("downloadUrl", "/api/v1/courses/" + course.getId() + "/materials/" + activityId + "/file");
        content.put("previewUrl", "/api/v1/courses/" + course.getId() + "/materials/" + activityId + "/file?inline=true");

        CourseActivity activity = newMaterialActivity(
                course.getId(),
                activityId,
                chapterId,
                StringUtils.hasText(title) ? title : originalName,
                content,
                Boolean.TRUE.equals(publish)
        );
        courseActivityMapper.insert(activity);
        return new IdVO(activity.getId());
    }

    public CourseMaterialFileResource downloadMaterial(String authorization, String courseId, String activityId, boolean inline) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        CourseActivity activity = resolveMaterialActivity(course.getId(), activityId);
        if (ROLE_STUDENT.equals(member.getRole()) && !isPublishedMaterial(activity)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料不存在");
        }

        JsonNode content = materialContentNode(activity);
        if (!"file".equals(content.path("source").asText())) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "该资料不是本机上传文件");
        }
        String storedName = content.path("storedName").asText();
        if (!StringUtils.hasText(storedName)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料文件不存在");
        }
        Path path = buildMaterialStoragePath(course.getId(), activity.getId(), storedName);
        if (!Files.exists(path) || !Files.isRegularFile(path)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料文件不存在");
        }
        Resource resource = new FileSystemResource(path);
        String fileName = content.path("fileName").asText(activity.getTitle());
        String contentType = inline ? materialPreviewContentType(fileName, content.path("contentType").asText()) : materialDownloadContentType(content.path("contentType").asText());
        long contentLength = content.path("sizeBytes").asLong(0L);
        return new CourseMaterialFileResource(resource, fileName, contentType, contentLength);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO markMaterialStudy(String authorization, String courseId, String activityId, String status) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), authUser.getId());
        CourseActivity activity = resolveMaterialActivity(course.getId(), activityId);
        if (ROLE_STUDENT.equals(member.getRole()) && !isPublishedMaterial(activity)) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料不存在");
        }
        String normalizedStatus = "completed".equalsIgnoreCase(status) ? "completed" : "learning";
        Map<String, Object> content = materialContentMap(activity);
        Map<String, Object> records = materialStudyRecords(content);
        Map<String, Object> record = new HashMap<>();
        LocalDateTime now = DateTimeUtils.now();
        record.put("status", normalizedStatus);
        record.put("updatedAt", now.toString());
        if ("completed".equals(normalizedStatus)) {
            record.put("completedAt", now.toString());
        }
        records.put(authUser.getId(), record);
        content.put("studyRecords", records);
        activity.setContent(materialContent(content));
        activity.setUpdatedAt(now);
        courseActivityMapper.updateById(activity);
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO setMaterialPublished(String authorization, String courseId, String activityId, boolean published) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        CourseActivity activity = resolveMaterialActivity(course.getId(), activityId);
        activity.setStatus(published ? MATERIAL_STATUS_PUBLISHED : MATERIAL_STATUS_DRAFT);
        activity.setUpdatedAt(DateTimeUtils.now());
        courseActivityMapper.updateById(activity);
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO deleteMaterial(String authorization, String courseId, String activityId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        resolveMaterialActivity(course.getId(), activityId);
        int updated = courseActivityMapper.update(null, new UpdateWrapper<CourseActivity>()
                .eq("deleted", 0)
                .eq("course_id", course.getId())
                .eq("id", activityId)
                .eq("type", TYPE_MATERIAL)
                .set("deleted", 1)
                .set("updated_at", DateTimeUtils.now()));
        if (updated == 0) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料不存在");
        }
        return new SuccessVO(true);
    }

    @Transactional(rollbackFor = Exception.class)
    public SuccessVO sortMaterials(String authorization, String courseId, SortMaterialActivitiesRequest request) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), authUser.getId());
        if (request.activityIds() == null || request.activityIds().isEmpty()) {
            return new SuccessVO(true);
        }
        int order = 1;
        LocalDateTime now = DateTimeUtils.now();
        for (String activityId : request.activityIds()) {
            resolveMaterialActivity(course.getId(), activityId);
            courseActivityMapper.update(null, new LambdaUpdateWrapper<CourseActivity>()
                    .set(CourseActivity::getDisplayOrder, order++)
                    .set(CourseActivity::getUpdatedAt, now)
                    .eq(CourseActivity::getDeleted, 0)
                    .eq(CourseActivity::getCourseId, course.getId())
                    .eq(CourseActivity::getId, activityId)
                    .eq(CourseActivity::getType, TYPE_MATERIAL));
        }
        return new SuccessVO(true);
    }

    public List<CalendarEventVO> listCalendar(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        return courseCalendarEventMapper.selectList(new LambdaQueryWrapper<CourseCalendarEvent>()
                        .eq(CourseCalendarEvent::getCourseId, course.getId())
                        .orderByAsc(CourseCalendarEvent::getEventDate))
                .stream()
                .map(event -> new CalendarEventVO(event.getEventDate(), event.getTitle()))
                .toList();
    }

    @Transactional(rollbackFor = Exception.class)
    public CoursePackageVO createPackage(String authorization, String courseId) {
        AuthUser authUser = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), authUser.getId());
        LocalDateTime now = DateTimeUtils.now();
        CoursePackage coursePackage = new CoursePackage();
        coursePackage.setId(UUID.randomUUID().toString());
        coursePackage.setCourseId(course.getId());
        coursePackage.setStatus("ready");
        coursePackage.setDownloadUrl("/api/v1/courses/" + course.getId() + "/package/download/" + coursePackage.getId());
        coursePackage.setCreatedAt(now);
        coursePackage.setUpdatedAt(now);
        coursePackageMapper.insert(coursePackage);
        return new CoursePackageVO(coursePackage.getDownloadUrl());
    }

    private boolean isStudentVisibleActivity(CourseActivity activity) {
        return !TYPE_MATERIAL.equals(activity.getType()) || isPublishedMaterial(activity);
    }

    private boolean isPublishedMaterial(CourseActivity activity) {
        return TYPE_MATERIAL.equals(activity.getType()) && MATERIAL_STATUS_PUBLISHED.equals(activity.getStatus());
    }

    private String normalizeMaterialStatus(String status) {
        return MATERIAL_STATUS_PUBLISHED.equals(status) || "published".equalsIgnoreCase(status) || "已发布".equals(status)
                ? MATERIAL_STATUS_PUBLISHED
                : MATERIAL_STATUS_DRAFT;
    }

    private CourseActivity newMaterialActivity(
            String courseId,
            String activityId,
            String chapterId,
            String title,
            Map<String, Object> content,
            boolean publish
    ) {
        LocalDateTime now = DateTimeUtils.now();
        CourseActivity activity = new CourseActivity();
        activity.setId(activityId);
        activity.setCourseId(courseId);
        activity.setChapterId(StringUtils.hasText(chapterId) ? chapterId : null);
        activity.setTitle(title);
        activity.setType(TYPE_MATERIAL);
        activity.setContent(materialContent(content));
        activity.setStatus(publish ? MATERIAL_STATUS_PUBLISHED : MATERIAL_STATUS_DRAFT);
        activity.setDisplayOrder(nextActivityOrder(courseId));
        activity.setDeleted(0);
        activity.setCreatedAt(now);
        activity.setUpdatedAt(now);
        return activity;
    }

    private Map<String, Object> materialBaseContent(String source, String stage, String materialType, String copyright, String category) {
        Map<String, Object> content = new HashMap<>();
        content.put("source", source);
        content.put("category", StringUtils.hasText(category) ? category : "learning");
        if (StringUtils.hasText(stage)) content.put("stage", stage);
        if (StringUtils.hasText(materialType)) content.put("materialType", materialType);
        if (StringUtils.hasText(copyright)) content.put("copyright", copyright);
        return content;
    }

    private String materialContent(Map<String, Object> content) {
        try {
            return objectMapper.writeValueAsString(content);
        } catch (JsonProcessingException exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "资料信息保存失败");
        }
    }

    private Map<String, Object> materialContentMap(CourseActivity activity) {
        try {
            return objectMapper.readValue(
                    StringUtils.hasText(activity.getContent()) ? activity.getContent() : "{}",
                    new TypeReference<>() {
                    }
            );
        } catch (JsonProcessingException exception) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "资料信息格式错误");
        }
    }

    private Map<String, Object> materialStudyRecords(Map<String, Object> content) {
        Object rawRecords = content.get("studyRecords");
        if (rawRecords instanceof Map<?, ?> rawMap) {
            Map<String, Object> records = new HashMap<>();
            rawMap.forEach((key, value) -> records.put(String.valueOf(key), value));
            return records;
        }
        return new HashMap<>();
    }

    private JsonNode materialContentNode(CourseActivity activity) {
        try {
            return objectMapper.readTree(StringUtils.hasText(activity.getContent()) ? activity.getContent() : "{}");
        } catch (JsonProcessingException exception) {
            throw new BusinessException(ResponseCode.BAD_REQUEST, "资料信息格式错误");
        }
    }

    private void requireChapterExists(Course course, String chapterId) {
        if (!StringUtils.hasText(chapterId)) {
            return;
        }
        CourseChapter chapter = courseChapterMapper.selectOne(new LambdaQueryWrapper<CourseChapter>()
                .eq(CourseChapter::getDeleted, 0)
                .eq(CourseChapter::getCourseId, course.getId())
                .eq(CourseChapter::getId, chapterId)
                .last("LIMIT 1"));
        if (chapter == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "章节不存在");
        }
    }

    private CourseActivity resolveMaterialActivity(String courseId, String activityId) {
        CourseActivity activity = courseActivityMapper.selectOne(new LambdaQueryWrapper<CourseActivity>()
                .eq(CourseActivity::getDeleted, 0)
                .eq(CourseActivity::getCourseId, courseId)
                .eq(CourseActivity::getId, activityId)
                .eq(CourseActivity::getType, TYPE_MATERIAL)
                .last("LIMIT 1"));
        if (activity == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "资料不存在");
        }
        return activity;
    }

    private String normalizeExternalUrl(String rawUrl) {
        String trimmed = rawUrl == null ? "" : rawUrl.trim();
        try {
            URI uri = new URI(trimmed);
            String scheme = uri.getScheme();
            if (("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme)) && StringUtils.hasText(uri.getHost())) {
                return uri.toString();
            }
        } catch (URISyntaxException ignored) {
            // fall through
        }
        throw new BusinessException(ResponseCode.BAD_REQUEST, "请输入有效的 http(s) 外链地址");
    }

    private Path buildMaterialStoragePath(String courseId, String activityId, String fileName) {
        return Path.of(MATERIAL_UPLOAD_DIR)
                .toAbsolutePath()
                .normalize()
                .resolve(courseId)
                .resolve(activityId)
                .resolve(fileName)
                .normalize();
    }

    private String sanitizeFileName(String fileName) {
        return fileName.replaceAll("[\\\\/:*?\"<>|]", "_");
    }

    private String materialFileKind(String fileName, String contentType) {
        String normalizedName = fileName == null ? "" : fileName.toLowerCase();
        String normalizedContentType = contentType == null ? "" : contentType.toLowerCase();
        if (normalizedName.endsWith(".svg") || normalizedName.endsWith(".html") || normalizedName.endsWith(".htm")) return "other";
        if (normalizedContentType.startsWith("image/")
                || normalizedName.endsWith(".png")
                || normalizedName.endsWith(".jpg")
                || normalizedName.endsWith(".jpeg")
                || normalizedName.endsWith(".gif")
                || normalizedName.endsWith(".webp")
                || normalizedName.endsWith(".bmp")) return "image";
        if (normalizedName.endsWith(".txt") || normalizedContentType.startsWith("text/plain")) return "text";
        if (normalizedName.endsWith(".pdf") || "application/pdf".equals(normalizedContentType)) return "pdf";
        if (normalizedName.endsWith(".docx")) return "docx";
        if (normalizedName.endsWith(".doc")) return "doc";
        if (normalizedName.endsWith(".pptx")) return "pptx";
        if (normalizedName.endsWith(".ppt")) return "ppt";
        if (normalizedName.endsWith(".xlsx")) return "xlsx";
        if (normalizedName.endsWith(".xls")) return "xls";
        if (normalizedName.endsWith(".zip") || "application/zip".equals(normalizedContentType)) return "zip";
        return "other";
    }

    private String materialPreviewContentType(String fileName, String contentType) {
        String kind = materialFileKind(fileName, contentType);
        if ("image".equals(kind) || "text".equals(kind)) return materialDownloadContentType(contentType);
        if ("pdf".equals(kind)) return "application/pdf";
        return materialDownloadContentType(contentType);
    }

    private String materialDownloadContentType(String contentType) {
        return StringUtils.hasText(contentType) ? contentType : "application/octet-stream";
    }

    private PageResponse<CourseVO> listByMembership(
            String userId,
            String memberRole,
            String courseStatus,
            boolean pinnedOnly,
            boolean archivedOnly,
            int page,
            int pageSize,
            String search
    ) {
        int normalizedPage = Math.max(page, 1);
        int normalizedPageSize = Math.max(pageSize, 1);
        LambdaQueryWrapper<CourseMember> wrapper = new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getUserId, userId)
                .orderByDesc(CourseMember::getPinned)
                .orderByAsc(CourseMember::getDisplayOrder)
                .orderByDesc(CourseMember::getJoinedAt);
        if (StringUtils.hasText(memberRole)) {
            wrapper.eq(CourseMember::getRole, memberRole);
        }
        if (pinnedOnly) {
            wrapper.eq(CourseMember::getPinned, 1);
        }
        List<CourseMember> memberships = courseMemberMapper.selectList(wrapper);
        List<CourseVO> all = new ArrayList<>();
        for (CourseMember membership : memberships) {
            Course course = courseMapper.selectById(membership.getCourseId());
            if (course == null || course.getDeleted() == 1) {
                continue;
            }
            boolean memberArchived = membership.getArchived() != null && membership.getArchived() == 1;
            if (archivedOnly) {
                if (!memberArchived && !ARCHIVED.equals(course.getStatus())) {
                    continue;
                }
            } else if (memberArchived) {
                continue;
            }
            if (StringUtils.hasText(courseStatus) && !courseStatus.equals(course.getStatus())) {
                continue;
            }
            if (StringUtils.hasText(search) && !course.getName().contains(search)) {
                continue;
            }
            all.add(CourseVO.of(
                    course,
                    countMembers(course.getId()),
                    membership.getPinned() != null && membership.getPinned() == 1,
                    membership.getRole()
            ));
        }
        all.sort(Comparator.comparing(CourseVO::isPinned).reversed());
        int from = Math.min((normalizedPage - 1) * normalizedPageSize, all.size());
        int to = Math.min(from + normalizedPageSize, all.size());
        return PageResponse.of(all.subList(from, to), all.size(), normalizedPage, normalizedPageSize);
    }

    private User getUser(String userId) {
        User user = userMapper.selectById(userId);
        if (user == null || user.getDeleted() == 1) {
            throw new BusinessException(ResponseCode.UNAUTHORIZED, "用户不存在或已禁用");
        }
        return user;
    }

    private Course resolveCourse(String courseIdOrName) {
        Course byId = courseMapper.selectById(courseIdOrName);
        if (byId != null && byId.getDeleted() == 0) {
            return byId;
        }
        Course byName = courseMapper.selectOne(new LambdaQueryWrapper<Course>()
                .eq(Course::getDeleted, 0)
                .eq(Course::getName, courseIdOrName)
                .last("LIMIT 1"));
        if (byName == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "课程不存在");
        }
        return byName;
    }

    private CourseMember requireMember(String courseId, String userId) {
        CourseMember member = findMember(courseId, userId);
        if (member == null) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "非课程成员");
        }
        return member;
    }

    private CourseActivity resolveTopicActivity(String courseId, String topicId) {
        CourseActivity topic = courseActivityMapper.selectOne(new LambdaQueryWrapper<CourseActivity>()
                .eq(CourseActivity::getDeleted, 0)
                .eq(CourseActivity::getCourseId, courseId)
                .eq(CourseActivity::getId, topicId)
                .eq(CourseActivity::getType, TYPE_TOPIC)
                .last("LIMIT 1"));
        if (topic == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "话题不存在");
        }
        return topic;
    }

    private void requireTeacher(String courseId, String userId) {
        CourseMember member = requireMember(courseId, userId);
        if (!ROLE_TEACHER.equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有课程教师可以操作");
        }
    }

    private CourseMember findMember(String courseId, String userId) {
        return courseMemberMapper.selectOne(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId)
                .eq(CourseMember::getUserId, userId)
                .last("LIMIT 1"));
    }

    private CourseMember findMemberIncludingDeleted(String courseId, String userId) {
        return courseMemberMapper.selectOne(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getCourseId, courseId)
                .eq(CourseMember::getUserId, userId)
                .last("LIMIT 1"));
    }

    private long countMembers(String courseId) {
        Long count = courseMemberMapper.selectCount(new LambdaQueryWrapper<CourseMember>()
                .eq(CourseMember::getDeleted, 0)
                .eq(CourseMember::getCourseId, courseId));
        return count == null ? 0 : count;
    }

    private CourseMember newMember(String courseId, String userId, String role, LocalDateTime now) {
        CourseMember member = new CourseMember();
        member.setId(UUID.randomUUID().toString());
        member.setCourseId(courseId);
        member.setUserId(userId);
        member.setRole(role);
        member.setPinned(0);
        member.setArchived(0);
        member.setDisplayOrder(0);
        member.setJoinedAt(now);
        member.setDeleted(0);
        member.setCreatedAt(now);
        member.setUpdatedAt(now);
        return member;
    }

    private String generateJoinCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder builder = new StringBuilder();
            for (int i = 0; i < 6; i++) {
                builder.append(JOIN_CODE_CHARS.charAt(secureRandom.nextInt(JOIN_CODE_CHARS.length())));
            }
            String code = builder.toString();
            Long count = courseMapper.selectCount(new LambdaQueryWrapper<Course>().eq(Course::getJoinCode, code));
            if (count == null || count == 0) {
                return code;
            }
        }
        throw new BusinessException(ResponseCode.CONFLICT, "加课码生成失败");
    }

    private String generateDisabledJoinCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder builder = new StringBuilder(DISABLED_JOIN_CODE_PREFIX);
            for (int i = 0; i < 5; i++) {
                builder.append(JOIN_CODE_CHARS.charAt(secureRandom.nextInt(JOIN_CODE_CHARS.length())));
            }
            String code = builder.toString();
            Long count = courseMapper.selectCount(new LambdaQueryWrapper<Course>().eq(Course::getJoinCode, code));
            if (count == null || count == 0) {
                return code;
            }
        }
        throw new BusinessException(ResponseCode.CONFLICT, "加课码停用失败");
    }

    private boolean isJoinCodeDisabled(String joinCode) {
        return joinCode != null && joinCode.startsWith(DISABLED_JOIN_CODE_PREFIX);
    }

    private Map<String, String> copyChapters(String sourceCourseId, String targetCourseId, LocalDateTime now) {
        List<CourseChapter> chapters = courseChapterMapper.selectList(new LambdaQueryWrapper<CourseChapter>()
                .eq(CourseChapter::getDeleted, 0)
                .eq(CourseChapter::getCourseId, sourceCourseId)
                .orderByAsc(CourseChapter::getDisplayOrder));
        Map<String, String> copiedIds = new HashMap<>();
        for (CourseChapter sourceChapter : chapters) {
            CourseChapter targetChapter = new CourseChapter();
            targetChapter.setId(UUID.randomUUID().toString());
            targetChapter.setCourseId(targetCourseId);
            targetChapter.setTitle(sourceChapter.getTitle());
            targetChapter.setDisplayOrder(sourceChapter.getDisplayOrder());
            targetChapter.setDeleted(0);
            targetChapter.setCreatedAt(now);
            targetChapter.setUpdatedAt(now);
            courseChapterMapper.insert(targetChapter);
            copiedIds.put(sourceChapter.getId(), targetChapter.getId());
        }
        return copiedIds;
    }

    private void copyActivities(
            String sourceCourseId,
            String targetCourseId,
            Map<String, String> copiedChapterIds,
            LocalDateTime now
    ) {
        List<CourseActivity> activities = courseActivityMapper.selectList(new LambdaQueryWrapper<CourseActivity>()
                .eq(CourseActivity::getDeleted, 0)
                .eq(CourseActivity::getCourseId, sourceCourseId)
                .orderByAsc(CourseActivity::getDisplayOrder));
        for (CourseActivity sourceActivity : activities) {
            CourseActivity targetActivity = new CourseActivity();
            targetActivity.setId(UUID.randomUUID().toString());
            targetActivity.setCourseId(targetCourseId);
            targetActivity.setChapterId(StringUtils.hasText(sourceActivity.getChapterId())
                    ? copiedChapterIds.get(sourceActivity.getChapterId())
                    : null);
            targetActivity.setTitle(sourceActivity.getTitle());
            targetActivity.setType(sourceActivity.getType());
            targetActivity.setContent(sourceActivity.getContent());
            targetActivity.setDeadline(sourceActivity.getDeadline());
            targetActivity.setAssignmentType(sourceActivity.getAssignmentType());
            targetActivity.setTotalScore(sourceActivity.getTotalScore());
            targetActivity.setStatus(sourceActivity.getStatus());
            targetActivity.setDisplayOrder(sourceActivity.getDisplayOrder());
            targetActivity.setDeleted(0);
            targetActivity.setCreatedAt(now);
            targetActivity.setUpdatedAt(now);
            courseActivityMapper.insert(targetActivity);
        }
    }

    private void copyCalendarEvents(String sourceCourseId, String targetCourseId, LocalDateTime now) {
        List<CourseCalendarEvent> events = courseCalendarEventMapper.selectList(new LambdaQueryWrapper<CourseCalendarEvent>()
                .eq(CourseCalendarEvent::getCourseId, sourceCourseId)
                .orderByAsc(CourseCalendarEvent::getEventDate));
        for (CourseCalendarEvent sourceEvent : events) {
            CourseCalendarEvent targetEvent = new CourseCalendarEvent();
            targetEvent.setId(UUID.randomUUID().toString());
            targetEvent.setCourseId(targetCourseId);
            targetEvent.setTitle(sourceEvent.getTitle());
            targetEvent.setEventDate(sourceEvent.getEventDate());
            targetEvent.setCreatedAt(now);
            targetEvent.setUpdatedAt(now);
            courseCalendarEventMapper.insert(targetEvent);
        }
    }

    private int nextChapterOrder(String courseId) {
        Long count = courseChapterMapper.selectCount(new LambdaQueryWrapper<CourseChapter>()
                .eq(CourseChapter::getDeleted, 0)
                .eq(CourseChapter::getCourseId, courseId));
        return count == null ? 1 : count.intValue() + 1;
    }

    private int nextActivityOrder(String courseId) {
        Long count = courseActivityMapper.selectCount(new LambdaQueryWrapper<CourseActivity>()
                .eq(CourseActivity::getDeleted, 0)
                .eq(CourseActivity::getCourseId, courseId));
        return count == null ? 1 : count.intValue() + 1;
    }
}

