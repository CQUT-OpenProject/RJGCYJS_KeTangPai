package com.xinke.course.dto;

import java.util.List;

public record SortMaterialActivitiesRequest(
        List<String> activityIds
) {
}
