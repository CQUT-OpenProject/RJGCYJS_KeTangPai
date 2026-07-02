package com.xinke.homework.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.xinke.homework.entity.HomeworkGrade;
import com.xinke.homework.mapper.HomeworkGradeMapper;
import com.xinke.auth.entity.User;
import com.xinke.auth.mapper.UserMapper;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.exception.BusinessException;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseActivity;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.mapper.CourseActivityMapper;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import com.xinke.homework.HomeworkStorageProperties;
import com.xinke.homework.dto.ReturnHomeworkRequest;
import com.xinke.homework.dto.ReviewHomeworkRequest;
import com.xinke.homework.dto.SubmitHomeworkRequest;
import com.xinke.homework.entity.HomeworkAttachment;
import com.xinke.homework.entity.HomeworkSubmission;
import com.xinke.homework.mapper.HomeworkAttachmentMapper;
import com.xinke.homework.mapper.HomeworkContentAttachmentMapper;
import com.xinke.homework.mapper.HomeworkSubmissionMapper;
import com.xinke.homework.vo.HomeworkSubmissionVO;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeast;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HomeworkServiceImplTest {

    @Mock private AuthTokenService authTokenService;
    @Mock private CourseMapper courseMapper;
    @Mock private CourseMemberMapper courseMemberMapper;
    @Mock private CourseActivityMapper courseActivityMapper;
    @Mock private UserMapper userMapper;
    @Mock private HomeworkSubmissionMapper homeworkSubmissionMapper;
    @Mock private HomeworkAttachmentMapper homeworkAttachmentMapper;
    @Mock private HomeworkContentAttachmentMapper homeworkContentAttachmentMapper;
    @Mock private HomeworkGradeMapper homeworkGradeMapper;

    private HomeworkServiceImpl homeworkService;

    @BeforeEach
    void setUp() {
        HomeworkStorageProperties storageProperties = new HomeworkStorageProperties();
        storageProperties.setUploadDir("uploads/homework");
        homeworkService = new HomeworkServiceImpl(
                authTokenService,
                courseMapper,
                courseMemberMapper,
                courseActivityMapper,
                userMapper,
                homeworkSubmissionMapper,
                homeworkAttachmentMapper,
                homeworkContentAttachmentMapper,
                homeworkGradeMapper,
                storageProperties
        );
    }

    @Test
    void submitUpdatesStatusToSubmitted() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        CourseMember member = member("student");
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member);
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        User student = student();
        when(userMapper.selectById("student-1")).thenReturn(student);
        HomeworkSubmission submission = draftSubmission();
        when(homeworkSubmissionMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(submission);
        HomeworkAttachment attachment = new HomeworkAttachment();
        attachment.setId("att-1");
        attachment.setSubmissionId("sub-1");
        when(homeworkAttachmentMapper.selectList(any(LambdaQueryWrapper.class))).thenReturn(List.of(attachment));

        HomeworkSubmissionVO result = homeworkService.submit(
                "Bearer token", "course-1", "hw-1",
                new SubmitHomeworkRequest("我的作业内容", null)
        );

        assertThat(result.status()).isEqualTo("submitted");
        ArgumentCaptor<HomeworkSubmission> captor = ArgumentCaptor.forClass(HomeworkSubmission.class);
        verify(homeworkSubmissionMapper, atLeast(1)).updateById(captor.capture());
        HomeworkSubmission lastUpdate = captor.getAllValues().get(captor.getAllValues().size() - 1);
        assertThat(lastUpdate.getStatus()).isEqualTo("submitted");
        assertThat(lastUpdate.getMessage()).isEqualTo("我的作业内容");
    }

    @Test
    void submitRejectsWhenNoAttachments() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("student-1", "student"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("student"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        when(userMapper.selectById("student-1")).thenReturn(student());
        when(homeworkSubmissionMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(draftSubmission());
        when(homeworkAttachmentMapper.selectList(any(LambdaQueryWrapper.class))).thenReturn(List.of());

        assertThatThrownBy(() -> homeworkService.submit(
                "Bearer token", "course-1", "hw-1",
                new SubmitHomeworkRequest("内容", null)
        )).isInstanceOf(BusinessException.class)
                .hasMessageContaining("请先上传作业附件");
    }

    @Test
    void reviewUpdatesScoreAndStatus() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("teacher"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        HomeworkSubmission submission = submittedSubmission();
        when(homeworkSubmissionMapper.selectById("sub-1")).thenReturn(submission);
        User studentUser = student();
        when(userMapper.selectById("student-1")).thenReturn(studentUser);
        when(homeworkGradeMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(null);
        when(homeworkGradeMapper.selectById(any())).thenReturn(null);
        when(homeworkGradeMapper.insert(any(HomeworkGrade.class))).thenReturn(1);

        HomeworkSubmissionVO result = homeworkService.review(
                "Bearer token", "course-1", "hw-1", "sub-1",
                new ReviewHomeworkRequest(new BigDecimal("85"), new BigDecimal("100"), "做得不错")
        );

        assertThat(result.status()).isEqualTo("reviewed");
        assertThat(result.score()).isEqualByComparingTo(new BigDecimal("85"));
        ArgumentCaptor<HomeworkSubmission> captor = ArgumentCaptor.forClass(HomeworkSubmission.class);
        verify(homeworkSubmissionMapper).updateById(captor.capture());
        assertThat(captor.getValue().getScore()).isEqualByComparingTo(new BigDecimal("85"));
        assertThat(captor.getValue().getFeedback()).isEqualTo("做得不错");
    }

    @Test
    void reviewRejectsScoreExceedingTotal() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("teacher"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        when(homeworkSubmissionMapper.selectById("sub-1")).thenReturn(submittedSubmission());

        assertThatThrownBy(() -> homeworkService.review(
                "Bearer token", "course-1", "hw-1", "sub-1",
                new ReviewHomeworkRequest(new BigDecimal("150"), new BigDecimal("100"), "")
        )).isInstanceOf(BusinessException.class)
                .hasMessageContaining("分数不能超过满分");
    }

    @Test
    void reviewRejectsDraftSubmission() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("teacher"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        HomeworkSubmission draft = draftSubmission();
        when(homeworkSubmissionMapper.selectById("sub-1")).thenReturn(draft);

        assertThatThrownBy(() -> homeworkService.review(
                "Bearer token", "course-1", "hw-1", "sub-1",
                new ReviewHomeworkRequest(new BigDecimal("80"), new BigDecimal("100"), "")
        )).isInstanceOf(BusinessException.class)
                .hasMessageContaining("学生尚未确认提交");
    }

    @Test
    void returnSubmissionSetsStatusToReturned() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("teacher"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        HomeworkSubmission submission = submittedSubmission();
        when(homeworkSubmissionMapper.selectById("sub-1")).thenReturn(submission);
        when(userMapper.selectById("student-1")).thenReturn(student());

        HomeworkSubmissionVO result = homeworkService.returnSubmission(
                "Bearer token", "course-1", "hw-1", "sub-1",
                new ReturnHomeworkRequest("请修改格式")
        );

        assertThat(result.status()).isEqualTo("returned");
        ArgumentCaptor<HomeworkSubmission> captor = ArgumentCaptor.forClass(HomeworkSubmission.class);
        verify(homeworkSubmissionMapper).updateById(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo("returned");
        assertThat(captor.getValue().getScore()).isNull();
        assertThat(captor.getValue().getFeedback()).isEqualTo("请修改格式");
    }

    @Test
    void returnSubmissionRejectsDraftStatus() {
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));
        when(courseMapper.selectById("course-1")).thenReturn(course());
        when(courseMemberMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(member("teacher"));
        when(courseActivityMapper.selectOne(any(LambdaQueryWrapper.class))).thenReturn(homeworkActivity());
        when(homeworkSubmissionMapper.selectById("sub-1")).thenReturn(draftSubmission());

        assertThatThrownBy(() -> homeworkService.returnSubmission(
                "Bearer token", "course-1", "hw-1", "sub-1",
                new ReturnHomeworkRequest("")
        )).isInstanceOf(BusinessException.class)
                .hasMessageContaining("学生尚未提交作业");
    }

    @Test
    void resolveCourseThrowsWhenDeleted() {
        Course deletedCourse = course();
        deletedCourse.setDeleted(1);
        when(courseMapper.selectById("course-1")).thenReturn(deletedCourse);
        when(authTokenService.parseBearerToken("Bearer token")).thenReturn(new AuthUser("teacher-1", "teacher"));

        assertThatThrownBy(() -> homeworkService.review(
                "Bearer token", "course-1", "hw-1", "sub-1",
                new ReviewHomeworkRequest(new BigDecimal("80"), new BigDecimal("100"), "")
        )).isInstanceOf(BusinessException.class)
                .hasMessageContaining("课程不存在");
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

    private CourseMember member(String role) {
        CourseMember member = new CourseMember();
        member.setId("member-1");
        member.setCourseId("course-1");
        member.setUserId("teacher".equals(role) ? "teacher-1" : "student-1");
        member.setRole(role);
        member.setPinned(0);
        member.setArchived(0);
        member.setDeleted(0);
        return member;
    }

    private CourseActivity homeworkActivity() {
        CourseActivity activity = new CourseActivity();
        activity.setId("hw-1");
        activity.setCourseId("course-1");
        activity.setTitle("第一次作业");
        activity.setType("homework");
        activity.setTotalScore(new BigDecimal("100"));
        activity.setStatus("published");
        activity.setDeleted(0);
        return activity;
    }

    private User student() {
        User user = new User();
        user.setId("student-1");
        user.setName("张三");
        user.setAccount("student01");
        user.setRole("student");
        user.setDeleted(0);
        return user;
    }

    private HomeworkSubmission draftSubmission() {
        HomeworkSubmission submission = new HomeworkSubmission();
        submission.setId("sub-1");
        submission.setCourseId("course-1");
        submission.setHomeworkId("hw-1");
        submission.setStudentId("student-1");
        submission.setStudentName("张三");
        submission.setStatus("draft");
        submission.setTotalScore(new BigDecimal("100"));
        submission.setWordCount(0);
        submission.setReviewCount(0);
        return submission;
    }

    private HomeworkSubmission submittedSubmission() {
        HomeworkSubmission submission = draftSubmission();
        submission.setStatus("submitted");
        submission.setMessage("我的作业");
        return submission;
    }
}
