package com.xinke.homework;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 作业文件存储配置属性
 */
@ConfigurationProperties(prefix = "app.homework.storage")
public class HomeworkStorageProperties {

    private String uploadDir = "uploads/homework";

    public String getUploadDir() {
        return uploadDir;
    }

    public void setUploadDir(String uploadDir) {
        this.uploadDir = uploadDir;
    }
}
