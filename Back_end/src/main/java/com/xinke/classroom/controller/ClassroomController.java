package com.xinke.classroom.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import com.xinke.classroom.dto.AttendanceRequest;
import com.xinke.classroom.dto.QuestionRequest;
import com.xinke.classroom.dto.RushRequest;
import com.xinke.classroom.dto.StartClassRequest;
import com.xinke.classroom.service.impl.ClassroomServiceImpl;
import com.xinke.classroom.vo.AttendanceVO;
import com.xinke.classroom.vo.BlackboardVO;
import com.xinke.classroom.vo.ClassStartVO;
import com.xinke.classroom.vo.LiveVO;
import com.xinke.classroom.vo.QuestionVO;
import com.xinke.classroom.vo.RecordVO;
import com.xinke.classroom.vo.RushVO;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/classrooms")
public class ClassroomController {

    private final ClassroomServiceImpl classroomService;

    public ClassroomController(ClassroomServiceImpl classroomService) {
        this.classroomService = classroomService;
    }

    /** 教师发起一节课堂。 */
    @PostMapping("/start")
    @SaCheckRole("teacher")
    public ClassStartVO start(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody StartClassRequest request
    ) {
        return classroomService.start(authorization, request);
    }

    /** 教师发布指定课程的课堂签到。 */
    @PostMapping("/{courseId}/attendance")
    @SaCheckRole("teacher")
    public AttendanceVO attendance(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody AttendanceRequest request
    ) {
        return classroomService.attendance(authorization, courseId, request);
    }

    /** 教师发布指定课程的课堂提问。 */
    @PostMapping("/{courseId}/question")
    @SaCheckRole("teacher")
    public QuestionVO question(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestBody QuestionRequest request
    ) {
        return classroomService.question(authorization, courseId, request);
    }

    /** 教师发布指定课程的抢答活动。 */
    @PostMapping("/{courseId}/rush")
    @SaCheckRole("teacher")
    public RushVO rush(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestBody RushRequest request
    ) {
        return classroomService.rush(authorization, courseId, request);
    }

    /** 查询指定课程的课堂黑板内容。 */
    @GetMapping("/{courseId}/blackboard")
    @SaCheckLogin
    public BlackboardVO blackboard(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return classroomService.blackboard(authorization, courseId);
    }

    /** 教师创建指定课程的直播入口。 */
    @PostMapping("/{courseId}/live")
    @SaCheckRole("teacher")
    public LiveVO live(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return classroomService.live(authorization, courseId);
    }

    /** 教师生成指定课程的课堂录制记录。 */
    @PostMapping("/{courseId}/record")
    @SaCheckRole("teacher")
    public RecordVO record(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return classroomService.record(authorization, courseId);
    }
}

