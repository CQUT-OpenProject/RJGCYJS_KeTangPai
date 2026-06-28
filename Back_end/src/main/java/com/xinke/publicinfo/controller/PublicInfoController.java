package com.xinke.publicinfo.controller;

import com.xinke.common.response.PageResponse;
import com.xinke.publicinfo.service.impl.PublicInfoServiceImpl;
import com.xinke.publicinfo.vo.NewsVO;
import com.xinke.publicinfo.vo.ProductVO;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/public")
public class PublicInfoController {

    private final PublicInfoServiceImpl publicInfoService;

    public PublicInfoController(PublicInfoServiceImpl publicInfoService) {
        this.publicInfoService = publicInfoService;
    }

    /** 分页查询公开新闻列表。 */
    @GetMapping("/news")
    public PageResponse<NewsVO> news(
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "20") int pageSize
    ) {
        return publicInfoService.news(page, pageSize);
    }

    /** 查询公开新闻详情。 */
    @GetMapping("/news/{newsId}")
    public NewsVO newsDetail(@PathVariable String newsId) {
        return publicInfoService.newsDetail(newsId);
    }

    /** 查询公开产品信息列表。 */
    @GetMapping("/products")
    public List<ProductVO> products() {
        return publicInfoService.products();
    }
}

