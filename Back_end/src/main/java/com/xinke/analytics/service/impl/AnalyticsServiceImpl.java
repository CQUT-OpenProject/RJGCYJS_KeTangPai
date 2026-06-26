package com.xinke.analytics.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xinke.analytics.entity.AnalyticsSnapshot;
import com.xinke.analytics.entity.Grade;
import com.xinke.analytics.entity.KnowledgeGraphEdge;
import com.xinke.analytics.entity.KnowledgeGraphNode;
import com.xinke.analytics.mapper.AnalyticsSnapshotMapper;
import com.xinke.analytics.mapper.GradeMapper;
import com.xinke.analytics.mapper.KnowledgeGraphEdgeMapper;
import com.xinke.analytics.mapper.KnowledgeGraphNodeMapper;
import com.xinke.analytics.service.AnalyticsService;
import com.xinke.analytics.vo.AchievementVO;
import com.xinke.analytics.vo.AnalyticsVO;
import com.xinke.analytics.vo.CourseIntroductionVO;
import com.xinke.analytics.vo.GradeVO;
import com.xinke.analytics.vo.KnowledgeEdgeVO;
import com.xinke.analytics.vo.KnowledgeGraphVO;
import com.xinke.analytics.vo.KnowledgeNodeVO;
import com.xinke.analytics.vo.MasteryLevelVO;
import com.xinke.common.auth.AuthTokenService;
import com.xinke.common.auth.AuthUser;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.course.entity.Course;
import com.xinke.course.entity.CourseActivity;
import com.xinke.course.entity.CourseChapter;
import com.xinke.course.entity.CourseMember;
import com.xinke.course.mapper.CourseActivityMapper;
import com.xinke.course.mapper.CourseChapterMapper;
import com.xinke.course.mapper.CourseMapper;
import com.xinke.course.mapper.CourseMemberMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Collections;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class AnalyticsServiceImpl implements AnalyticsService {

    private final AuthTokenService authTokenService;
    private final CourseMapper courseMapper;
    private final CourseMemberMapper courseMemberMapper;
    private final CourseChapterMapper courseChapterMapper;
    private final CourseActivityMapper courseActivityMapper;
    private final GradeMapper gradeMapper;
    private final AnalyticsSnapshotMapper snapshotMapper;
    private final KnowledgeGraphNodeMapper nodeMapper;
    private final KnowledgeGraphEdgeMapper edgeMapper;
    private final ObjectMapper objectMapper;

    public AnalyticsServiceImpl(
            AuthTokenService authTokenService,
            CourseMapper courseMapper,
            CourseMemberMapper courseMemberMapper,
            CourseChapterMapper courseChapterMapper,
            CourseActivityMapper courseActivityMapper,
            GradeMapper gradeMapper,
            AnalyticsSnapshotMapper snapshotMapper,
            KnowledgeGraphNodeMapper nodeMapper,
            KnowledgeGraphEdgeMapper edgeMapper,
            ObjectMapper objectMapper
    ) {
        this.authTokenService = authTokenService;
        this.courseMapper = courseMapper;
        this.courseMemberMapper = courseMemberMapper;
        this.courseChapterMapper = courseChapterMapper;
        this.courseActivityMapper = courseActivityMapper;
        this.gradeMapper = gradeMapper;
        this.snapshotMapper = snapshotMapper;
        this.nodeMapper = nodeMapper;
        this.edgeMapper = edgeMapper;
        this.objectMapper = objectMapper;
    }

    @Override
    public AnalyticsVO analytics(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), user.getId());
        AnalyticsSnapshot snapshot = latestSnapshot(course.getId());
        if (snapshot != null) {
            return new AnalyticsVO(
                    course.getId(),
                    snapshot.totalStudents == null ? 0 : snapshot.totalStudents,
                    zeroIfNull(snapshot.averageScore),
                    zeroIfNull(snapshot.participationRate),
                    parseMastery(snapshot.masteryJson)
            );
        }
        List<Grade> grades = gradeMapper.selectList(new QueryWrapper<Grade>().eq("course_id", course.getId()));
        BigDecimal average = averageScore(grades);
        int totalStudents = countStudents(course.getId());
        BigDecimal participation = totalStudents == 0 ? BigDecimal.ZERO : BigDecimal.valueOf(grades.stream().map(grade -> grade.studentId).distinct().count())
                .divide(BigDecimal.valueOf(totalStudents), 4, RoundingMode.HALF_UP);
        return new AnalyticsVO(course.getId(), totalStudents, average, participation, Collections.emptyList());
    }

    @Override
    public List<GradeVO> grades(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        CourseMember member = requireMember(course.getId(), user.getId());
        QueryWrapper<Grade> wrapper = new QueryWrapper<Grade>().eq("course_id", course.getId()).orderByDesc("created_at");
        if (!"teacher".equals(member.getRole())) {
            wrapper.eq("student_id", user.getId());
        }
        return gradeMapper.selectList(wrapper).stream().map(GradeVO::from).toList();
    }

    @Override
    public AchievementVO achievement(String authorization, String courseId) {
        AnalyticsVO analytics = analytics(authorization, courseId);
        BigDecimal mastery = analytics.averageScore().divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        return new AchievementVO(analytics.participationRate(), mastery);
    }

    @Override
    public CourseIntroductionVO introduction(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), user.getId());
        List<CourseChapter> chapters = courseChapterMapper.selectList(new QueryWrapper<CourseChapter>()
                .eq("deleted", 0)
                .eq("course_id", course.getId())
                .orderByAsc("display_order"));
        String syllabus = chapters.isEmpty()
                ? ""
                : String.join("\n", chapters.stream().map(CourseChapter::getTitle).toList());
        String description = StringUtils.hasText(course.getDescription()) ? course.getDescription() : "暂无课程介绍";
        return new CourseIntroductionVO(description, List.of("完成课程学习活动", "掌握课程核心知识点"), syllabus);
    }

    @Override
    public KnowledgeGraphVO knowledgeGraph(String authorization, String courseId) {
        AuthUser user = authTokenService.parseBearerToken(authorization);
        Course course = resolveCourse(courseId);
        requireMember(course.getId(), user.getId());
        List<KnowledgeNodeVO> nodes = nodeMapper.selectList(new QueryWrapper<KnowledgeGraphNode>()
                        .eq("course_id", course.getId()))
                .stream()
                .map(node -> new KnowledgeNodeVO(node.id, node.label, zeroIfNull(node.mastery)))
                .toList();
        List<KnowledgeEdgeVO> edges = edgeMapper.selectList(new QueryWrapper<KnowledgeGraphEdge>()
                        .eq("course_id", course.getId()))
                .stream()
                .map(edge -> new KnowledgeEdgeVO(edge.sourceNodeId, edge.targetNodeId, edge.relation))
                .toList();
        return new KnowledgeGraphVO(course.getId(), nodes, edges);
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

    private AnalyticsSnapshot latestSnapshot(String courseId) {
        return snapshotMapper.selectOne(new QueryWrapper<AnalyticsSnapshot>()
                .eq("course_id", courseId)
                .orderByDesc("created_at")
                .last("LIMIT 1"));
    }

    private int countStudents(String courseId) {
        Long count = courseMemberMapper.selectCount(new QueryWrapper<CourseMember>()
                .eq("deleted", 0)
                .eq("course_id", courseId)
                .eq("role", "student"));
        return count == null ? 0 : count.intValue();
    }

    private BigDecimal averageScore(List<Grade> grades) {
        if (grades.isEmpty()) {
            return BigDecimal.ZERO;
        }
        BigDecimal total = grades.stream().map(grade -> zeroIfNull(grade.score)).reduce(BigDecimal.ZERO, BigDecimal::add);
        return total.divide(BigDecimal.valueOf(grades.size()), 2, RoundingMode.HALF_UP);
    }

    private List<MasteryLevelVO> parseMastery(String json) {
        if (!StringUtils.hasText(json)) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {
            });
        } catch (Exception exception) {
            return Collections.emptyList();
        }
    }

    private BigDecimal zeroIfNull(BigDecimal value) {
        return value == null ? BigDecimal.ZERO : value;
    }
}

