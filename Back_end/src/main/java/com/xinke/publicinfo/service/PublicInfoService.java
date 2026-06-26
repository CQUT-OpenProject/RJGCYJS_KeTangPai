package com.xinke.publicinfo.service;

import com.xinke.common.response.PageResponse;
import com.xinke.publicinfo.vo.NewsVO;
import com.xinke.publicinfo.vo.ProductVO;
import java.util.List;

public interface PublicInfoService {

    PageResponse<NewsVO> news(int page, int pageSize);

    NewsVO newsDetail(String newsId);

    List<ProductVO> products();
}

