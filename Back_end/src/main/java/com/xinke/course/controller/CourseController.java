package com.xinke.course.controller;

import cn.dev33.satoken.annotation.SaCheckLogin;
import cn.dev33.satoken.annotation.SaCheckRole;
import com.xinke.common.response.PageResponse;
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
import com.xinke.course.service.impl.CourseServiceImpl;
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
import jakarta.validation.Valid;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/courses")
public class CourseController {

    private final CourseServiceImpl courseService;

    public CourseController(CourseServiceImpl courseService) {
        this.courseService = courseService;
    }

    /** 教师创建新课程。 */
    @PostMapping("/create")
    @SaCheckRole("teacher")
    public CourseVO createCourse(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody CreateCourseRequest request
    ) {
        return courseService.createCourse(authorization, request);
    }

    /** 学生通过邀请码加入课程。 */
    @PostMapping("/join")
    @SaCheckRole("student")
    public JoinCourseVO joinCourse(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @Valid @RequestBody JoinCourseRequest request
    ) {
        return courseService.joinCourse(authorization, request);
    }

    /** 查询教师正在教学的课程列表。 */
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

    /** 查询学生正在学习的课程列表。 */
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

    /** 查询当前用户协助管理的课程列表。 */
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

    /** 查询当前用户置顶的课程列表。 */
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

    /** 查询当前用户归档的课程列表。 */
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

    /** 查询指定课程详情。 */
    @GetMapping("/{courseId}")
    @SaCheckLogin
    public CourseDetailVO detail(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.getCourseDetail(authorization, courseId);
    }

    /** 教师更新指定课程信息。 */
    @PutMapping("/{courseId}")
    @SaCheckRole("teacher")
    public CourseVO update(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestBody UpdateCourseRequest request
    ) {
        return courseService.updateCourse(authorization, courseId, request);
    }

    /** 教师停用指定课程的加课码。 */
    @PutMapping("/{courseId}/join-code/disable")
    @SaCheckRole("teacher")
    public CourseVO disableJoinCode(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.disableJoinCode(authorization, courseId);
    }

    /** 教师重置指定课程的加课码。 */
    @PutMapping("/{courseId}/join-code/reset")
    @SaCheckRole("teacher")
    public CourseVO resetJoinCode(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.resetJoinCode(authorization, courseId);
    }

    /** 设置或取消当前用户对指定课程的置顶。 */
    @PutMapping("/{courseId}/pin")
    @SaCheckLogin
    public SuccessVO pin(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody PinCourseRequest request
    ) {
        return courseService.togglePin(authorization, courseId, request);
    }

    /** 教师结课指定课程。 */
    @PutMapping("/{courseId}/close")
    @SaCheckRole("teacher")
    public SuccessVO close(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.closeCourse(authorization, courseId);
    }

    /** 当前用户归档指定课程。 */
    @PutMapping("/{courseId}/archive")
    @SaCheckLogin
    public SuccessVO archive(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.archiveCourse(authorization, courseId);
    }

    /** 当前用户恢复指定归档课程。 */
    @PutMapping("/{courseId}/restore")
    @SaCheckLogin
    public SuccessVO restore(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.restoreCourse(authorization, courseId);
    }

    /** 教师删除指定课程。 */
    @DeleteMapping("/{courseId}")
    @SaCheckRole("teacher")
    public SuccessVO delete(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.deleteCourse(authorization, courseId);
    }

    /** 当前用户退出指定课程。 */
    @DeleteMapping("/{courseId}/members/me")
    @SaCheckLogin
    public SuccessVO leave(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.leaveCourse(authorization, courseId);
    }

    /** 教师复制指定课程为新课程。 */
    @PostMapping("/{courseId}/copy")
    @SaCheckRole("teacher")
    public CourseVO copy(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.copyCourse(authorization, courseId);
    }

    /** 查询指定课程的成员列表。 */
    @GetMapping("/{courseId}/members")
    @SaCheckLogin
    public List<MemberVO> members(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listMembers(authorization, courseId);
    }

    /** 保存当前用户的课程排序。 */
    @PutMapping("/sort")
    @SaCheckLogin
    public SuccessVO sort(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestBody SortCoursesRequest request
    ) {
        return courseService.sortCourses(authorization, request);
    }

    /** 查询指定课程的动态列表。 */
    @GetMapping("/{courseId}/activities")
    @SaCheckLogin
    public List<ActivityVO> activities(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listActivities(authorization, courseId);
    }

    /** 查询指定课程的章节目录。 */
    @GetMapping("/{courseId}/chapters")
    @SaCheckLogin
    public List<ChapterVO> chapters(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listChapters(authorization, courseId);
    }

    /** 教师为指定课程新增章节。 */
    @PostMapping("/{courseId}/chapters")
    @SaCheckRole("teacher")
    public IdVO addChapter(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody AddChapterRequest request
    ) {
        return courseService.addChapter(authorization, courseId, request);
    }

    /** 教师为指定课程新增内容资源。 */
    @PostMapping("/{courseId}/contents")
    @SaCheckRole("teacher")
    public IdVO addContent(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody AddContentRequest request
    ) {
        return courseService.addContent(authorization, courseId, request);
    }

    /** 查询指定话题详情及评论。 */
    @GetMapping("/{courseId}/topics/{topicId}")
    @SaCheckLogin
    public TopicDetailVO topicDetail(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String topicId
    ) {
        return courseService.getTopicDetail(authorization, courseId, topicId);
    }

    /** 查询指定话题评论。 */
    @GetMapping("/{courseId}/topics/{topicId}/comments")
    @SaCheckLogin
    public List<TopicCommentVO> topicComments(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String topicId
    ) {
        return courseService.listTopicComments(authorization, courseId, topicId);
    }

    /** 当前课程成员发表话题评论。 */
    @PostMapping("/{courseId}/topics/{topicId}/comments")
    @SaCheckLogin
    public TopicCommentVO addTopicComment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String topicId,
            @Valid @RequestBody TopicCommentRequest request
    ) {
        return courseService.addTopicComment(authorization, courseId, topicId, request);
    }

    /** 查询指定资料评论。 */
    @GetMapping("/{courseId}/materials/{activityId}/comments")
    @SaCheckLogin
    public List<TopicCommentVO> materialComments(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String activityId
    ) {
        return courseService.listMaterialComments(authorization, courseId, activityId);
    }

    /** 当前课程成员发表资料评论。 */
    @PostMapping("/{courseId}/materials/{activityId}/comments")
    @SaCheckLogin
    public TopicCommentVO addMaterialComment(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String activityId,
            @Valid @RequestBody TopicCommentRequest request
    ) {
        return courseService.addMaterialComment(authorization, courseId, activityId, request);
    }

    /** 教师从外链导入资料。 */
    @PostMapping("/{courseId}/materials/link")
    @SaCheckRole("teacher")
    public IdVO addMaterialLink(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @Valid @RequestBody AddMaterialLinkRequest request
    ) {
        return courseService.addMaterialLink(authorization, courseId, request);
    }

    /** 教师上传本机资料。 */
    @PostMapping("/{courseId}/materials/upload")
    @SaCheckRole("teacher")
    public IdVO uploadMaterial(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String title,
            @RequestParam(required = false) String chapterId,
            @RequestParam(required = false) String stage,
            @RequestParam(required = false) String materialType,
            @RequestParam(required = false) String copyright,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Boolean publish
    ) {
        return courseService.uploadMaterial(authorization, courseId, file, title, chapterId, stage, materialType, copyright, category, publish);
    }

    /** 下载或预览资料文件。 */
    @GetMapping("/{courseId}/materials/{activityId}/file")
    @SaCheckLogin
    public ResponseEntity<Resource> materialFile(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String activityId,
            @RequestParam(defaultValue = "false") boolean inline
    ) {
        CourseMaterialFileResource file = courseService.downloadMaterial(authorization, courseId, activityId, inline);
        ContentDisposition disposition = (inline ? ContentDisposition.inline() : ContentDisposition.attachment())
                .filename(file.fileName(), StandardCharsets.UTF_8)
                .build();
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .contentLength(file.contentLength())
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.resource());
    }

    /** 学生更新资料学习状态。 */
    @PostMapping("/{courseId}/materials/{activityId}/study")
    @SaCheckLogin
    public SuccessVO studyMaterial(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String activityId,
            @RequestParam(defaultValue = "learning") String status
    ) {
        return courseService.markMaterialStudy(authorization, courseId, activityId, status);
    }

    /** 发布或取消发布资料。 */
    @PutMapping("/{courseId}/materials/{activityId}/publish")
    @SaCheckRole("teacher")
    public SuccessVO publishMaterial(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String activityId,
            @RequestParam(defaultValue = "true") boolean published
    ) {
        return courseService.setMaterialPublished(authorization, courseId, activityId, published);
    }

    /** 删除资料。 */
    @DeleteMapping("/{courseId}/materials/{activityId}")
    @SaCheckRole("teacher")
    public SuccessVO deleteMaterial(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @PathVariable String activityId
    ) {
        return courseService.deleteMaterial(authorization, courseId, activityId);
    }

    /** 教师保存资料排序。 */
    @PutMapping("/{courseId}/materials/order")
    @SaCheckRole("teacher")
    public SuccessVO sortMaterials(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId,
            @RequestBody SortMaterialActivitiesRequest request
    ) {
        return courseService.sortMaterials(authorization, courseId, request);
    }

    /** 查询指定课程的日历事件。 */
    @GetMapping("/{courseId}/calendar")
    @SaCheckLogin
    public List<CalendarEventVO> calendar(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.listCalendar(authorization, courseId);
    }

    /** 生成指定课程的课程包。 */
    @PostMapping("/{courseId}/package")
    @SaCheckLogin
    public CoursePackageVO createPackage(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @PathVariable String courseId
    ) {
        return courseService.createPackage(authorization, courseId);
    }
}

