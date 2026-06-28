package com.xinke.classroom.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.xinke.classroom.dto.AttendanceRequest;
import com.xinke.classroom.dto.QuestionRequest;
import com.xinke.classroom.dto.RushRequest;
import com.xinke.classroom.dto.StartClassRequest;
import com.xinke.classroom.entity.AttendanceRecord;
import com.xinke.classroom.entity.ClassroomBlackboard;
import com.xinke.classroom.entity.ClassroomLiveSession;
import com.xinke.classroom.entity.ClassroomQuestion;
import com.xinke.classroom.entity.ClassroomRecord;
import com.xinke.classroom.entity.ClassroomRushAnswer;
import com.xinke.classroom.entity.ClassroomSession;
import com.xinke.classroom.mapper.AttendanceRecordMapper;
import com.xinke.classroom.mapper.ClassroomBlackboardMapper;
import com.xinke.classroom.mapper.ClassroomLiveSessionMapper;
import com.xinke.classroom.mapper.ClassroomQuestionMapper;
import com.xinke.classroom.mapper.ClassroomRecordMapper;
import com.xinke.classroom.mapper.ClassroomRushAnswerMapper;
import com.xinke.classroom.mapper.ClassroomSessionMapper;
import com.xinke.classroom.service.ClassroomService;
import com.xinke.classroom.vo.AttendanceVO;
import com.xinke.classroom.vo.BlackboardVO;
import com.xinke.classroom.vo.ClassStartVO;
import com.xinke.classroom.vo.LiveVO;
import com.xinke.classroom.vo.QuestionVO;
import com.xinke.classroom.vo.RecordVO;
import com.xinke.classroom.vo.RushVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.util.DateTimeUtils;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

@Service
public class ClassroomServiceImpl implements ClassroomService {

    private final AuthTokenService authTokenService;
    private final CourseMapper courseMapper;
    private final CourseMemberMapper courseMemberMapper;
    private final ClassroomSessionMapper sessionMapper;
    private final AttendanceRecordMapper attendanceMapper;
    private final ClassroomQuestionMapper questionMapper;
    private final ClassroomRushAnswerMapper rushMapper;
    private final ClassroomBlackboardMapper blackboardMapper;
    private final ClassroomLiveSessionMapper liveMapper;
    private final ClassroomRecordMapper recordMapper;

    public ClassroomServiceImpl(
            AuthTokenService authTokenService,
            CourseMapper courseMapper,
            CourseMemberMapper courseMemberMapper,
            ClassroomSessionMapper sessionMapper,
            AttendanceRecordMapper attendanceMapper,
            ClassroomQuestionMapper questionMapper,
            ClassroomRushAnswerMapper rushMapper,
            ClassroomBlackboardMapper blackboardMapper,
            ClassroomLiveSessionMapper liveMapper,
            ClassroomRecordMapper recordMapper
    ) {
        this.authTokenService = authTokenService;
        this.courseMapper = courseMapper;
        this.courseMemberMapper = courseMemberMapper;
        this.sessionMapper = sessionMapper;
        this.attendanceMapper = attendanceMapper;
        this.questionMapper = questionMapper;
        this.rushMapper = rushMapper;
        this.blackboardMapper = blackboardMapper;
        this.liveMapper = liveMapper;
        this.recordMapper = recordMapper;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public ClassStartVO start(String authorization, StartClassRequest request) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(request.courseId());
        requireTeacher(course.getId(), user.getId());
        LocalDateTime now = DateTimeUtils.now();
        ClassroomSession session = new ClassroomSession();
        session.id = UUID.randomUUID().toString();
        session.courseId = course.getId();
        session.startedBy = user.getId();
        session.startTime = now;
        session.status = "active";
        session.createdAt = now;
        session.updatedAt = now;
        sessionMapper.insert(session);
        return new ClassStartVO(session.id, session.startTime);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public AttendanceVO attendance(String authorization, String courseId, AttendanceRequest request) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), user.getId());
        LocalDateTime now = DateTimeUtils.now();
        AttendanceRecord record = new AttendanceRecord();
        record.id = UUID.randomUUID().toString();
        record.courseId = course.getId();
        record.sessionId = latestSessionId(course.getId());
        record.attendanceDate = LocalDate.now();
        record.status = "absent";
        record.method = request.method();
        record.createdAt = now;
        record.updatedAt = now;
        attendanceMapper.insert(record);
        return new AttendanceVO(record.id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public QuestionVO question(String authorization, String courseId, QuestionRequest request) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), user.getId());
        ClassroomQuestion question = new ClassroomQuestion();
        question.id = UUID.randomUUID().toString();
        question.courseId = course.getId();
        question.sessionId = latestSessionId(course.getId());
        question.content = StringUtils.hasText(request.content()) ? request.content() : "课堂提问";
        question.createdBy = user.getId();
        question.createdAt = DateTimeUtils.now();
        questionMapper.insert(question);
        return new QuestionVO(question.id);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public RushVO rush(String authorization, String courseId, RushRequest request) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), user.getId());
        LocalDateTime now = DateTimeUtils.now();
        ClassroomRushAnswer rush = new ClassroomRushAnswer();
        rush.id = UUID.randomUUID().toString();
        rush.courseId = course.getId();
        rush.sessionId = latestSessionId(course.getId());
        rush.question = StringUtils.hasText(request.question()) ? request.question() : "课堂抢答";
        rush.status = "active";
        rush.createdBy = user.getId();
        rush.createdAt = now;
        rush.updatedAt = now;
        rushMapper.insert(rush);
        return new RushVO(rush.id);
    }

    @Override
    public BlackboardVO blackboard(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), user.getId());
        ClassroomBlackboard blackboard = blackboardMapper.selectOne(new QueryWrapper<ClassroomBlackboard>()
                .eq("course_id", course.getId())
                .orderByDesc("updated_at")
                .last("LIMIT 1"));
        return new BlackboardVO(blackboard == null ? "" : blackboard.content);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public LiveVO live(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), user.getId());
        LocalDateTime now = DateTimeUtils.now();
        ClassroomLiveSession live = new ClassroomLiveSession();
        live.id = UUID.randomUUID().toString();
        live.courseId = course.getId();
        live.sessionId = latestSessionId(course.getId());
        live.liveUrl = "/api/v1/classrooms/live/" + live.id;
        live.status = "active";
        live.createdAt = now;
        live.updatedAt = now;
        liveMapper.insert(live);
        return new LiveVO(live.liveUrl);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public RecordVO record(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireTeacher(course.getId(), user.getId());
        LocalDateTime now = DateTimeUtils.now();
        ClassroomRecord record = new ClassroomRecord();
        record.id = UUID.randomUUID().toString();
        record.courseId = course.getId();
        record.sessionId = latestSessionId(course.getId());
        record.status = "recording";
        record.createdAt = now;
        record.updatedAt = now;
        recordMapper.insert(record);
        return new RecordVO(record.id);
    }

    private Course resolveCourse(String courseIdOrName) {
        Course byId = courseMapper.selectById(courseIdOrName);
        if (byId != null && byId.getDeleted() == 0) {
            return byId;
        }
        Course byName = courseMapper.selectOne(new QueryWrapper<Course>()
                .eq("deleted", 0)
                .eq("name", courseIdOrName)
                .last("LIMIT 1"));
        if (byName == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "课程不存在");
        }
        return byName;
    }

    private CourseMember requireMember(String courseId, String userId) {
        CourseMember member = courseMemberMapper.selectOne(new QueryWrapper<CourseMember>()
                .eq("deleted", 0)
                .eq("course_id", courseId)
                .eq("user_id", userId)
                .last("LIMIT 1"));
        if (member == null) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "非课程成员");
        }
        return member;
    }

    private void requireTeacher(String courseId, String userId) {
        CourseMember member = requireMember(courseId, userId);
        if (!"teacher".equals(member.getRole())) {
            throw new BusinessException(ResponseCode.FORBIDDEN, "只有课程教师可以操作");
        }
    }

    private String latestSessionId(String courseId) {
        ClassroomSession session = sessionMapper.selectOne(new QueryWrapper<ClassroomSession>()
                .eq("course_id", courseId)
                .eq("status", "active")
                .orderByDesc("start_time")
                .last("LIMIT 1"));
        return session == null ? null : session.id;
    }
}

