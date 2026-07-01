package com.xinke.classroom.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.xinke.classroom.dto.AttendanceRequest;
import com.xinke.classroom.dto.QuestionRequest;
import com.xinke.classroom.dto.RushRequest;
import com.xinke.classroom.dto.StartClassRequest;
import com.xinke.classroom.entity.AttendanceRecord;
import com.xinke.classroom.entity.ClassroomBlackboard;
import com.xinke.classroom.entity.ClassroomQuestion;
import com.xinke.classroom.entity.ClassroomRushAnswer;
import com.xinke.classroom.entity.ClassroomSession;
import com.xinke.classroom.mapper.AttendanceRecordMapper;
import com.xinke.classroom.mapper.ClassroomBlackboardMapper;
import com.xinke.classroom.mapper.ClassroomLiveSessionMapper;
import com.xinke.classroom.mapper.ClassroomQuestionMapper;
import com.xinke.classroom.mapper.ClassroomRecordMapper;
import com.xinke.classroom.mapper.ClassroomRushAnswerMapper;
import com.xinke.classroom.mapper.ClassroomSessionMapper;
import com.xinke.classroom.vo.AttendanceVO;
import com.xinke.classroom.vo.BlackboardVO;
import com.xinke.classroom.vo.ClassStartVO;
import com.xinke.classroom.vo.QuestionVO;
import com.xinke.classroom.vo.RushVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.exception.BusinessException;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClassroomServiceImplTest {

    @Mock private AuthTokenService authTokenService;
    @Mock private CourseMapper courseMapper;
    @Mock private CourseMemberMapper courseMemberMapper;
    @Mock private ClassroomSessionMapper sessionMapper;
    @Mock private AttendanceRecordMapper attendanceMapper;
    @Mock private ClassroomQuestionMapper questionMapper;
    @Mock private ClassroomRushAnswerMapper rushMapper;
    @Mock private ClassroomBlackboardMapper blackboardMapper;
    @Mock private ClassroomLiveSessionMapper liveMapper;
    @Mock private ClassroomRecordMapper recordMapper;

    private ClassroomServiceImpl classroomService;

    @BeforeEach
    void setUp() {
        classroomService = new ClassroomServiceImpl(
                authTokenService,
                courseMapper,
                courseMemberMapper,
                sessionMapper,
                attendanceMapper,
                questionMapper,
                rushMapper,
                blackboardMapper,
                liveMapper,
                recordMapper
        );
    }

    @Test
    void startCreatesActiveSessionForTeacher() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(teacherMember());
        when(sessionMapper.insert(any(ClassroomSession.class))).thenReturn(1);

        ClassStartVO result = classroomService.start("Bearer token", new StartClassRequest("course-1"));

        assertThat(result.classroomId()).isNotBlank();
        assertThat(result.startTime()).isNotNull();
        verify(sessionMapper).insert(any(ClassroomSession.class));
    }

    @Test
    void startRejectsNonTeacher() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(studentMember());

        assertThatThrownBy(() -> classroomService.start("Bearer token", new StartClassRequest("course-1")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("只有课程教师可以操作");
    }

    @Test
    void attendanceCreatesRecordForTeacher() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(teacherMember());
        when(attendanceMapper.insert(any(AttendanceRecord.class))).thenReturn(1);

        AttendanceVO result = classroomService.attendance("Bearer token", "course-1", new AttendanceRequest("qrcode"));

        assertThat(result.attendanceId()).isNotBlank();
        verify(attendanceMapper).insert(any(AttendanceRecord.class));
    }

    @Test
    void questionCreatesRecordWithContent() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(teacherMember());
        when(questionMapper.insert(any(ClassroomQuestion.class))).thenReturn(1);

        QuestionVO result = classroomService.question("Bearer token", "course-1", new QuestionRequest("什么是Spring?"));

        assertThat(result.questionId()).isNotBlank();
        ArgumentCaptor<ClassroomQuestion> captor =
                ArgumentCaptor.forClass(ClassroomQuestion.class);
        verify(questionMapper).insert(captor.capture());
        assertThat(captor.getValue().content).isEqualTo("什么是Spring?");
    }

    @Test
    void questionDefaultsContentWhenBlank() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(teacherMember());
        when(questionMapper.insert(any(ClassroomQuestion.class))).thenReturn(1);

        classroomService.question("Bearer token", "course-1", new QuestionRequest(""));

        ArgumentCaptor<ClassroomQuestion> captor =
                ArgumentCaptor.forClass(ClassroomQuestion.class);
        verify(questionMapper).insert(captor.capture());
        assertThat(captor.getValue().content).isEqualTo("课堂提问");
    }

    @Test
    void rushCreatesActiveRushAnswer() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(teacherMember());
        when(rushMapper.insert(any(ClassroomRushAnswer.class))).thenReturn(1);

        RushVO result = classroomService.rush("Bearer token", "course-1", new RushRequest("1+1=?"));

        assertThat(result.rushId()).isNotBlank();
        verify(rushMapper).insert(any(ClassroomRushAnswer.class));
    }

    @Test
    void blackboardReturnsContentForMember() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(studentMember());
        ClassroomBlackboard blackboard = new ClassroomBlackboard();
        blackboard.content = "今天学习Spring Boot";
        when(blackboardMapper.selectOne(any(QueryWrapper.class))).thenReturn(blackboard);

        BlackboardVO result = classroomService.blackboard("Bearer token", "course-1");

        assertThat(result.content()).isEqualTo("今天学习Spring Boot");
    }

    @Test
    void blackboardReturnsEmptyWhenNoRecord() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(studentMember());
        when(blackboardMapper.selectOne(any(QueryWrapper.class))).thenReturn(null);

        BlackboardVO result = classroomService.blackboard("Bearer token", "course-1");

        assertThat(result.content()).isEmpty();
    }

    @Test
    void startRejectsNonMember() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("stranger", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(QueryWrapper.class))).thenReturn(null);

        assertThatThrownBy(() -> classroomService.start("Bearer token", new StartClassRequest("course-1")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("非课程成员");
    }

    @Test
    void startRejectsDeletedCourse() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        Course deletedCourse = course();
        deletedCourse.setDeleted(1);
        when(courseMapper.selectById("course-1")).thenReturn(deletedCourse);
        when(courseMapper.selectOne(any(QueryWrapper.class))).thenReturn(null);

        assertThatThrownBy(() -> classroomService.start("Bearer token", new StartClassRequest("course-1")))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("课程不存在");
    }

    private Course course() {
        Course course = new Course();
        course.setId("course-1");
        course.setName("高级Java开发技术");
        course.setJoinCode("ABC123");
        course.setInstructorId("teacher-1");
        course.setInstructorName("邢欣来");
        course.setDeleted(0);
        return course;
    }

    private CourseMember teacherMember() {
        CourseMember member = new CourseMember();
        member.setId("member-t1");
        member.setCourseId("course-1");
        member.setUserId("teacher-1");
        member.setRole("teacher");
        member.setDeleted(0);
        return member;
    }

    private CourseMember studentMember() {
        CourseMember member = new CourseMember();
        member.setId("member-s1");
        member.setCourseId("course-1");
        member.setUserId("student-1");
        member.setRole("student");
        member.setDeleted(0);
        return member;
    }
}
