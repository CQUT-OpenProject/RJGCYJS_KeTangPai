package com.xinke.publicinfo.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.QueryWrapper;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.xinke.common.exception.BusinessException;
import com.xinke.common.response.PageResponse;
import com.xinke.publicinfo.entity.News;
import com.xinke.publicinfo.entity.Product;
import com.xinke.publicinfo.mapper.NewsMapper;
import com.xinke.publicinfo.mapper.ProductMapper;
import com.xinke.publicinfo.vo.NewsVO;
import com.xinke.publicinfo.vo.ProductVO;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PublicInfoServiceImplTest {

    @Mock private NewsMapper newsMapper;
    @Mock private ProductMapper productMapper;

    private PublicInfoServiceImpl publicInfoService;

    @BeforeEach
    void setUp() {
        publicInfoService = new PublicInfoServiceImpl(newsMapper, productMapper, new ObjectMapper());
    }

    @Test
    void newsReturnsPaginatedResults() {
        when(newsMapper.selectList(any(QueryWrapper.class)))
                .thenReturn(List.of(news("n1", "新闻1"), news("n2", "新闻2"), news("n3", "新闻3")));

        PageResponse<NewsVO> result = publicInfoService.news(1, 2);

        assertThat(result.getList()).hasSize(2);
        assertThat(result.getTotal()).isEqualTo(3);
    }

    @Test
    void newsSecondPageReturnsRemaining() {
        when(newsMapper.selectList(any(QueryWrapper.class)))
                .thenReturn(List.of(news("n1", "新闻1"), news("n2", "新闻2"), news("n3", "新闻3")));

        PageResponse<NewsVO> result = publicInfoService.news(2, 2);

        assertThat(result.getList()).hasSize(1);
    }

    @Test
    void newsEmptyPageReturnsEmptyList() {
        when(newsMapper.selectList(any(QueryWrapper.class))).thenReturn(List.of());

        PageResponse<NewsVO> result = publicInfoService.news(1, 10);

        assertThat(result.getList()).isEmpty();
        assertThat(result.getTotal()).isZero();
    }

    @Test
    void newsDetailByIdReturnsNews() {
        News news = news("n1", "平台公告");
        when(newsMapper.selectById("n1")).thenReturn(news);

        NewsVO result = publicInfoService.newsDetail("n1");

        assertThat(result.id()).isEqualTo("n1");
        assertThat(result.title()).isEqualTo("平台公告");
    }

    @Test
    void newsDetailByTitleFallsBack() {
        when(newsMapper.selectById("平台公告")).thenReturn(null);
        News news = news("n1", "平台公告");
        when(newsMapper.selectOne(any(QueryWrapper.class))).thenReturn(news);

        NewsVO result = publicInfoService.newsDetail("平台公告");

        assertThat(result.title()).isEqualTo("平台公告");
    }

    @Test
    void newsDetailThrowsWhenNotFound() {
        when(newsMapper.selectById("unknown")).thenReturn(null);
        when(newsMapper.selectOne(any(QueryWrapper.class))).thenReturn(null);

        assertThatThrownBy(() -> publicInfoService.newsDetail("unknown"))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("新闻不存在");
    }

    @Test
    void productsReturnsParsedJsonFields() {
        Product product = new Product();
        product.id = "p1";
        product.name = "新科教学平台";
        product.descriptionJson = "[\"描述1\",\"描述2\"]";
        product.tagsJson = "[\"教育\",\"AI\"]";
        product.displayOrder = 1;
        when(productMapper.selectList(any(QueryWrapper.class))).thenReturn(List.of(product));

        List<ProductVO> result = publicInfoService.products();

        assertThat(result).hasSize(1);
        assertThat(result.get(0).name()).isEqualTo("新科教学平台");
        assertThat(result.get(0).desc()).containsExactly("描述1", "描述2");
        assertThat(result.get(0).tags()).containsExactly("教育", "AI");
    }

    @Test
    void productsHandlesNullJson() {
        Product product = new Product();
        product.id = "p2";
        product.name = "产品A";
        product.descriptionJson = null;
        product.tagsJson = null;
        product.displayOrder = 1;
        when(productMapper.selectList(any(QueryWrapper.class))).thenReturn(List.of(product));

        List<ProductVO> result = publicInfoService.products();

        assertThat(result.get(0).desc()).isEmpty();
        assertThat(result.get(0).tags()).isEmpty();
    }

    @Test
    void productsThrowsOnInvalidJson() {
        Product product = new Product();
        product.id = "p3";
        product.name = "错误产品";
        product.descriptionJson = "invalid-json";
        product.tagsJson = "[]";
        product.displayOrder = 1;
        when(productMapper.selectList(any(QueryWrapper.class))).thenReturn(List.of(product));

        assertThatThrownBy(() -> publicInfoService.products())
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("公共数据格式错误");
    }

    private News news(String id, String title) {
        News news = new News();
        news.id = id;
        news.title = title;
        news.content = "内容";
        news.imageUrl = "https://example.com/img.png";
        news.publishDate = LocalDate.of(2025, 6, 1);
        return news;
    }
}
