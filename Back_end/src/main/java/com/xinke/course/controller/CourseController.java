package com.xinke.course.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import com.xinke.common.response.PageResponse;
import com.xinke.common.vo.IdVO;
import com.xinke.common.vo.SuccessVO;
import com.xinke.course.dto.AddChapterRequest;
import com.xinke.course.dto.AddContentRequest;
import com.xinke.course.dto.CreateCourseRequest;
import com.xinke.course.dto.JoinCourseRequest;
import com.xinke.course.dto.PinCourseRequest;
import com.xinke.course.dto.SortCoursesRequest;
import com.xinke.course.dto.UpdateCourseRequest;
import com.xinke.course.service.CourseService;
import com.xinke.course.vo.ActivityVO;
import com.xinke.course.vo.CalendarEventVO;
import com.xinke.course.vo.CourseDetailVO;
import com.xinke.course.vo.CoursePackageVO;
import com.xinke.course.vo.CourseVO;
import com.xinke.course.vo.JoinCourseVO;
import com.xinke.course.vo.MemberVO;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @PostMapping("/create")
    @SaCheckRole("teacher")
    public CourseVO createCourse(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody CreateCourseRequest request
    ) {
        return courseService.createCourse(authorization, request);
    }

    @PostMapping("/join")
    @SaCheckRole("student")
    public JoinCourseVO joinCourse(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody JoinCourseRequest request
    ) {
        return courseService.joinCourse(authorization, request);
    }

    @GetMapping("/teaching")
    @SaCheckRole("teacher")
    public PageResponse<CourseVO> teaching(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        return courseService.listTeachingCourses(authorization, page, pageSize, search);
    }

    @GetMapping("/learning")
    @SaCheckRole("student")
    public PageResponse<CourseVO> learning(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        return courseService.listLearningCourses(authorization, page, pageSize, search);
    }

    @GetMapping("/assisting")
    @SaCheckLogin
    public PageResponse<CourseVO> assisting(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        return courseService.listAssistingCourses(authorization, page, pageSize, search);
    }

    @GetMapping("/pinned")
    @SaCheckLogin
    public PageResponse<CourseVO> pinned(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        return courseService.listPinnedCourses(authorization, page, pageSize, search);
    }

    @GetMapping("/archived")
    @SaCheckLogin
    public PageResponse<CourseVO> archived(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize,
            @RequestParam(required = false) String search
    ) {
        return courseService.listArchivedCourses(authorization, page, pageSize, search);
    }

    @GetMapping("/{courseId}")
    @SaCheckLogin
    public CourseDetailVO detail(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.getCourseDetail(authorization, courseId);
    }

    @PutMapping("/{courseId}")
    @SaCheckRole("teacher")
    public CourseVO update(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestBody UpdateCourseRequest request
    ) {
        return courseService.updateCourse(authorization, courseId, request);
    }

    @PutMapping("/{courseId}/pin")
    @SaCheckLogin
    public SuccessVO pin(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody PinCourseRequest request
    ) {
        return courseService.togglePin(authorization, courseId, request);
    }

    @PutMapping("/{courseId}/archive")
    @SaCheckRole("teacher")
    public SuccessVO archive(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.archiveCourse(authorization, courseId);
    }

    @GetMapping("/{courseId}/members")
    @SaCheckLogin
    public List<MemberVO> members(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listMembers(authorization, courseId);
    }

    @PutMapping("/sort")
    @SaCheckLogin
    public SuccessVO sort(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody SortCoursesRequest request
    ) {
        return courseService.sortCourses(authorization, request);
    }

    @GetMapping("/{courseId}/activities")
    @SaCheckLogin
    public List<ActivityVO> activities(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listActivities(authorization, courseId);
    }

    @PostMapping("/{courseId}/chapters")
    @SaCheckRole("teacher")
    public IdVO addChapter(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody AddChapterRequest request
    ) {
        return courseService.addChapter(authorization, courseId, request);
    }

    @PostMapping("/{courseId}/contents")
    @SaCheckRole("teacher")
    public IdVO addContent(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody AddContentRequest request
    ) {
        return courseService.addContent(authorization, courseId, request);
    }

    @GetMapping("/{courseId}/calendar")
    @SaCheckLogin
    public List<CalendarEventVO> calendar(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listCalendar(authorization, courseId);
    }

    @PostMapping("/{courseId}/package")
    @SaCheckLogin
    public CoursePackageVO createPackage(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.createPackage(authorization, courseId);
    }
}

