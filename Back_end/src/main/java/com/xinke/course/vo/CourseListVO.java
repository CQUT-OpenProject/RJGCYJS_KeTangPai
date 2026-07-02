package com.xinke.course.vo;

import java.util.List;

/**
 * 课程列表分组响应，将正常课程、置顶课程与归档课程合并到一次接口返回中，
 * 由前端按字段分别处理。
 *
 * @param list     正常课程（既未置顶也未归档）
 * @param pinned   置顶课程（未归档）
 * @param archived 归档课程（成员归档或课程状态为 archived）
 */
public record CourseListVO(
        List<CourseVO> list,
        List<CourseVO> pinned,
        List<CourseVO> archived
) {
    public static CourseListVO empty() {
        return new CourseListVO(List.of(), List.of(), List.of());
    }
}
