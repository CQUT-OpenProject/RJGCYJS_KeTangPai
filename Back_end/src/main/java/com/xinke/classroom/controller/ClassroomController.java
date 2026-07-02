package com.xinke.classroom.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import cn.dev33.satoken.stp.StpUtil;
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
            @Valid @RequestBody StartClassRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.start(token, request);
    }

    /** 教师发布指定课程的课堂签到。 */
    @PostMapping("/{courseId}/attendance")
    @SaCheckRole("teacher")
    public AttendanceVO attendance(
            @PathVariable String courseId,
            @Valid @RequestBody AttendanceRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.attendance(token, courseId, request);
    }

    /** 教师发布指定课程的课堂提问。 */
    @PostMapping("/{courseId}/question")
    @SaCheckRole("teacher")
    public QuestionVO question(
            @PathVariable String courseId,
            @RequestBody QuestionRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.question(token, courseId, request);
    }

    /** 教师发布指定课程的抢答活动。 */
    @PostMapping("/{courseId}/rush")
    @SaCheckRole("teacher")
    public RushVO rush(
            @PathVariable String courseId,
            @RequestBody RushRequest request
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.rush(token, courseId, request);
    }

    /** 查询指定课程的课堂黑板内容。 */
    @GetMapping("/{courseId}/blackboard")
    @SaCheckLogin
    public BlackboardVO blackboard(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.blackboard(token, courseId);
    }

    /** 教师创建指定课程的直播入口。 */
    @PostMapping("/{courseId}/live")
    @SaCheckRole("teacher")
    public LiveVO live(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.live(token, courseId);
    }

    /** 教师生成指定课程的课堂录制记录。 */
    @PostMapping("/{courseId}/record")
    @SaCheckRole("teacher")
    public RecordVO record(
            @PathVariable String courseId
    ) {
        String token = StpUtil.getTokenValue();
        return classroomService.record(token, courseId);
    }
}

