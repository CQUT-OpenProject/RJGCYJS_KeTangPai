package com.xinke.common.response;

import java.util.Collections;
import java.util.List;

public class PageResponse<T> {

    private List<T> list;
    private long total;
    private long page;
    private long pageSize;
    private long totalPages;

    public PageResponse() {
    }

    private PageResponse(List<T> list, long total, long page, long pageSize) {
        this.list = list == null ? Collections.emptyList() : list;
        this.total = total;
        this.page = page;
        this.pageSize = pageSize;
        this.totalPages = pageSize <= 0 ? 0 : (long) Math.ceil((double) total / pageSize);
    }

    public static <T> PageResponse<T> of(List<T> list, long total, long page, long pageSize) {
        return new PageResponse<>(list, total, page, pageSize);
    }

    public List<T> getList() {
        return list;
    }

    public void setList(List<T> list) {
        this.list = list;
    }

    public long getTotal() {
        return total;
    }

    public void setTotal(long total) {
        this.total = total;
    }

    public long getPage() {
        return page;
    }

    public void setPage(long page) {
        this.page = page;
    }

    public long getPageSize() {
        return pageSize;
    }

    public void setPageSize(long pageSize) {
        this.pageSize = pageSize;
    }

    public long getTotalPages() {
        return totalPages;
    }

    public void setTotalPages(long totalPages) {
        this.totalPages = totalPages;
    }
}

