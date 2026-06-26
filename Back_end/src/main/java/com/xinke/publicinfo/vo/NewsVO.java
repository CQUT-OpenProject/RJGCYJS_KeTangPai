package com.xinke.publicinfo.vo;

import com.xinke.publicinfo.entity.News;
import java.time.LocalDate;

public record NewsVO(String id, String title, String content, String imageUrl, LocalDate date) {
    public static NewsVO from(News news) {
        return new NewsVO(news.id, news.title, news.content, news.imageUrl, news.publishDate);
    }
}

