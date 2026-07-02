package com.xinke.course.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.UpdateWrapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.auth.entity.User;
import com.xinke.course.dto.CreateCourseRequest;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseActivity;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.mapper.CourseActivityMapper;
import com.xinke.course.mapper.CourseCalendarEventMapper;
import com.xinke.course.mapper.CourseChapterMapper;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import com.xinke.course.mapper.CoursePackageMapper;
import com.xinke.course.mapper.TopicCommentMapper;
import com.xinke.homework.mapper.HomeworkSubmissionMapper;
import com.xinke.course.vo.CourseListVO;
import com.xinke.course.vo.CourseVO;
import com.xinke.course.vo.JoinCourseVO;
import com.xinke.auth.mapper.UserMapper;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CourseServiceImplTest {

    @Mock
    private AuthTokenService authTokenService;
    @Mock
    private UserMapper userMapper;
    @Mock
    private CourseMapper courseMapper;
    @Mock
    private CourseMemberMapper courseMemberMapper;
    @Mock
    private CourseChapterMapper courseChapterMapper;
    @Mock
    private CourseActivityMapper courseActivityMapper;
    @Mock
    private CourseCalendarEventMapper courseCalendarEventMapper;
    @Mock
    private CoursePackageMapper coursePackageMapper;
    @Mock
    private TopicCommentMapper topicCommentMapper;
    @Mock
    private HomeworkSubmissionMapper homeworkSubmissionMapper;

    private CourseServiceImpl courseService;

    @BeforeEach
    void setUp() {
        courseService = new CourseServiceImpl(
                authTokenService,
                userMapper,
                courseMapper,
                courseMemberMapper,
                courseChapterMapper,
                courseActivityMapper,
                courseCalendarEventMapper,
                coursePackageMapper,
                topicCommentMapper,
                homeworkSubmissionMapper
        );
    }

    @Test
    void createCourseSavesDescription() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(userMapper.selectById("teacher-1")).thenReturn(teacher());
        when(courseMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(0L);

        CourseVO result = courseService.createCourse(
                "Bearer token",
                new CreateCourseRequest("高级Java开发技术", "1班", "2025-2026 第二学期", "teacher", "<p>课程介绍</p>")
        );

        ArgumentCaptor<Course> courseCaptor = ArgumentCaptor.forClass(Course.class);
        verify(courseMapper).insert(courseCaptor.capture());
        Course savedCourse = courseCaptor.getValue();
        assertThat(savedCourse.getDescription()).isEqualTo("<p>课程介绍</p>");
        assertThat(result.name()).isEqualTo("高级Java开发技术");
    }

    @Test
    void leaveCourseSoftDeletesCurrentStudentMembership() {
        Course course = course();
        CourseMember member = member("student");
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course);
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member);

        courseService.leaveCourse("Bearer token", "course-1");

        ArgumentCaptor<CourseMember> memberCaptor = ArgumentCaptor.forClass(CourseMember.class);
        verify(courseMemberMapper).updateById(memberCaptor.capture());
        CourseMember savedMember = memberCaptor.getValue();
        assertThat(savedMember.getDeleted()).isEqualTo(1);
        assertThat(savedMember.getPinned()).isZero();
        assertThat(savedMember.getArchived()).isZero();
    }

    @Test
    void joinCourseReactivatesDeletedMembership() {
        Course course = course();
        CourseMember inactiveMember = member("student");
        inactiveMember.setDeleted(1);
        inactiveMember.setArchived(1);
        inactiveMember.setPinned(1);
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(course);
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(null, inactiveMember);
        when(courseMemberMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(1L);

        JoinCourseVO result = courseService.joinCourse("Bearer token", joinRequest());

        assertThat(result.role()).isEqualTo("student");
        assertThat(result.course().id()).isEqualTo("course-1");
        ArgumentCaptor<CourseMember> memberCaptor = ArgumentCaptor.forClass(CourseMember.class);
        verify(courseMemberMapper).updateById(memberCaptor.capture());
        CourseMember savedMember = memberCaptor.getValue();
        assertThat(savedMember.getDeleted()).isZero();
        assertThat(savedMember.getArchived()).isZero();
        assertThat(savedMember.getPinned()).isZero();
        verify(courseMemberMapper, never()).insert(any(CourseMember.class));
    }

    @Test
    void joinCourseRestoresArchivedMembership() {
        Course course = course();
        CourseMember archivedMember = member("student");
        archivedMember.setArchived(1);
        archivedMember.setPinned(1);
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(course);
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(archivedMember);
        when(courseMemberMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(1L);

        JoinCourseVO result = courseService.joinCourse("Bearer token", joinRequest());

        assertThat(result.role()).isEqualTo("student");
        assertThat(result.course().id()).isEqualTo("course-1");
        assertThat(result.course().memberRole()).isEqualTo("student");
        ArgumentCaptor<CourseMember> memberCaptor = ArgumentCaptor.forClass(CourseMember.class);
        verify(courseMemberMapper).updateById(memberCaptor.capture());
        CourseMember savedMember = memberCaptor.getValue();
        assertThat(savedMember.getArchived()).isZero();
        assertThat(savedMember.getPinned()).isZero();
        verify(courseMemberMapper, never()).insert(any(CourseMember.class));
    }

    @Test
    void listLearningCoursesGroupsArchivedCourses() {
        Course course = course();
        CourseMember archivedMember = member("student");
        archivedMember.setArchived(1);
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMemberMapper.selectList(any(LambdaQueryWrapper.class))).thenReturn(List.of(archivedMember));
        when(courseMapper.selectById("course-1")).thenReturn(course);
        when(courseMemberMapper.selectCount(any(LambdaQueryWrapper.class))).thenReturn(1L);

        CourseListVO result = courseService.listLearningCourses("Bearer token", "");

        assertThat(result.archived()).hasSize(1);
        assertThat(result.archived().get(0).id()).isEqualTo("course-1");
        assertThat(result.archived().get(0).memberRole()).isEqualTo("student");
        assertThat(result.list()).isEmpty();
        assertThat(result.pinned()).isEmpty();
    }

    @Test
    void deleteMaterialUsesConditionUpdateForLogicDelete() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("teacher"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(materialActivity());
        when(courseActivityMapper.update(isNull(), any(UpdateWrapper.class))).thenReturn(1);

        var result = courseService.deleteMaterial("Bearer token", "course-1", "material-1");

        assertThat(result.success()).isTrue();
        verify(courseActivityMapper).update(isNull(), any(UpdateWrapper.class));
        verify(courseActivityMapper, never()).updateById(any(CourseActivity.class));
    }

    @Test
    void markMaterialStudyStoresProgressInActivityContent() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("student"));
        CourseActivity activity = materialActivity();
        activity.setContent("{\"source\":\"file\"}");
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(activity);

        var result = courseService.markMaterialStudy("Bearer token", "course-1", "material-1", "completed");

        assertThat(result.success()).isTrue();
        ArgumentCaptor<CourseActivity> activityCaptor = ArgumentCaptor.forClass(CourseActivity.class);
        verify(courseActivityMapper).updateById(activityCaptor.capture());
        assertThat(activityCaptor.getValue().getContent()).contains("\"student-1\"");
        assertThat(activityCaptor.getValue().getContent()).contains("\"status\":\"completed\"");
    }

    private com.xinke.course.dto.JoinCourseRequest joinRequest() {
        return new com.xinke.course.dto.JoinCourseRequest("ABC123");
    }

    private Course course() {
        Course course = new Course();
        course.setId("course-1");
        course.setName("高级Java开发技术");
        course.setJoinCode("ABC123");
        course.setInstructorId("teacher-1");
        course.setInstructorName("邢欣来");
        course.setSemester("2025-2026 第二学期");
        course.setType("mixed");
        course.setStatus("active");
        course.setDeleted(0);
        return course;
    }

    private User teacher() {
        User user = new User();
        user.setId("teacher-1");
        user.setName("邢欣来");
        user.setRole("teacher");
        user.setDeleted(0);
        return user;
    }

    private CourseMember member(String role) {
        CourseMember member = new CourseMember();
        member.setId("member-1");
        member.setCourseId("course-1");
        member.setUserId("student-1");
        member.setRole(role);
        member.setPinned(0);
        member.setArchived(0);
        member.setDeleted(0);
        return member;
    }

    private CourseActivity materialActivity() {
        CourseActivity activity = new CourseActivity();
        activity.setId("material-1");
        activity.setCourseId("course-1");
        activity.setTitle("资料文件夹");
        activity.setType("material");
        activity.setContent("{\"source\":\"folder\"}");
        activity.setStatus("published");
        activity.setDeleted(0);
        return activity;
    }
}
