package com.xinke.publicinfo.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.response.PageResponse;
import com.xinke.publicinfo.entity.News;
import com.xinke.publicinfo.entity.Product;
import com.xinke.publicinfo.mapper.NewsMapper;
import com.xinke.publicinfo.mapper.ProductMapper;
import com.xinke.publicinfo.service.PublicInfoService;
import com.xinke.publicinfo.vo.NewsVO;
import com.xinke.publicinfo.vo.ProductVO;
import java.util.Collections;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class PublicInfoServiceImpl implements PublicInfoService {

    private final NewsMapper newsMapper;
    private final ProductMapper productMapper;
    private final ObjectMapper objectMapper;

    public PublicInfoServiceImpl(NewsMapper newsMapper, ProductMapper productMapper, ObjectMapper objectMapper) {
        this.newsMapper = newsMapper;
        this.productMapper = productMapper;
        this.objectMapper = objectMapper;
    }

    @Override
    public PageResponse<NewsVO> news(int page, int pageSize) {
        int normalizedPage = Math.max(page, 1);
        int normalizedPageSize = Math.max(pageSize, 1);
        List<NewsVO> all = newsMapper.selectList(new QueryWrapper<News>().orderByDesc("publish_date"))
                .stream()
                .map(NewsVO::from)
                .toList();
        int from = Math.min((normalizedPage - 1) * normalizedPageSize, all.size());
        int to = Math.min(from + normalizedPageSize, all.size());
        return PageResponse.of(all.subList(from, to), all.size(), normalizedPage, normalizedPageSize);
    }

    @Override
    public NewsVO newsDetail(String newsId) {
        News news = newsMapper.selectById(newsId);
        if (news == null) {
            news = newsMapper.selectOne(new QueryWrapper<News>().eq("title", newsId).last("LIMIT 1"));
        }
        if (news == null) {
            throw new BusinessException(ResponseCode.NOT_FOUND, "新闻不存在");
        }
        return NewsVO.from(news);
    }

    @Override
    public List<ProductVO> products() {
        return productMapper.selectList(new QueryWrapper<Product>().orderByAsc("display_order"))
                .stream()
                .map(product -> new ProductVO(product.name, parseStringList(product.descriptionJson), parseStringList(product.tagsJson)))
                .toList();
    }

    private List<String> parseStringList(String json) {
        if (json == null || json.isBlank()) {
            return Collections.emptyList();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<>() {
            });
        } catch (Exception exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "公共数据格式错误");
        }
    }
}

