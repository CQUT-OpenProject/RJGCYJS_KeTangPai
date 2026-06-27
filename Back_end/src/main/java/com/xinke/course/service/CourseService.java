package com.xinke.course.service;

import com.xinke.common.response.PageResponse;
import com.xinke.common.vo.IdVO;
import com.xinke.common.vo.SuccessVO;
import com.xinke.course.dto.AddChapterRequest;
import com.xinke.course.dto.AddContentRequest;
import com.xinke.course.dto.AddMaterialLinkRequest;
import com.xinke.course.dto.CreateCourseRequest;
import com.xinke.course.dto.JoinCourseRequest;
import com.xinke.course.dto.PinCourseRequest;
import com.xinke.course.dto.SortCoursesRequest;
import com.xinke.course.dto.TopicCommentRequest;
import com.xinke.course.dto.UpdateCourseRequest;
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
import java.util.List;
import org.springframework.web.multipart.MultipartFile;

public interface CourseService {

    CourseVO createCourse(String authorization, CreateCourseRequest request);

    JoinCourseVO joinCourse(String authorization, JoinCourseRequest request);

    PageResponse<CourseVO> listTeachingCourses(String authorization, int page, int pageSize, String search);

    PageResponse<CourseVO> listLearningCourses(String authorization, int page, int pageSize, String search);

    PageResponse<CourseVO> listAssistingCourses(String authorization, int page, int pageSize, String search);

    PageResponse<CourseVO> listPinnedCourses(String authorization, int page, int pageSize, String search);

    PageResponse<CourseVO> listArchivedCourses(String authorization, int page, int pageSize, String search);

    CourseDetailVO getCourseDetail(String authorization, String courseId);

    CourseVO updateCourse(String authorization, String courseId, UpdateCourseRequest request);

    CourseVO disableJoinCode(String authorization, String courseId);

    CourseVO resetJoinCode(String authorization, String courseId);

    SuccessVO togglePin(String authorization, String courseId, PinCourseRequest request);

    SuccessVO closeCourse(String authorization, String courseId);

    SuccessVO archiveCourse(String authorization, String courseId);

    SuccessVO restoreCourse(String authorization, String courseId);

    SuccessVO leaveCourse(String authorization, String courseId);

    SuccessVO deleteCourse(String authorization, String courseId);

    CourseVO copyCourse(String authorization, String courseId);

    List<MemberVO> listMembers(String authorization, String courseId);

    SuccessVO sortCourses(String authorization, SortCoursesRequest request);

    List<ActivityVO> listActivities(String authorization, String courseId);

    List<ChapterVO> listChapters(String authorization, String courseId);

    IdVO addChapter(String authorization, String courseId, AddChapterRequest request);

    IdVO addContent(String authorization, String courseId, AddContentRequest request);

    TopicDetailVO getTopicDetail(String authorization, String courseId, String topicId);

    List<TopicCommentVO> listTopicComments(String authorization, String courseId, String topicId);

    TopicCommentVO addTopicComment(String authorization, String courseId, String topicId, TopicCommentRequest request);

    IdVO addMaterialLink(String authorization, String courseId, AddMaterialLinkRequest request);

    IdVO uploadMaterial(String authorization, String courseId, MultipartFile file, String title, String chapterId, String stage, String materialType, String copyright, String category, Boolean publish);

    CourseMaterialFileResource downloadMaterial(String authorization, String courseId, String activityId, boolean inline);

    SuccessVO setMaterialPublished(String authorization, String courseId, String activityId, boolean published);

    SuccessVO deleteMaterial(String authorization, String courseId, String activityId);

    List<CalendarEventVO> listCalendar(String authorization, String courseId);

    CoursePackageVO createPackage(String authorization, String courseId);
}

