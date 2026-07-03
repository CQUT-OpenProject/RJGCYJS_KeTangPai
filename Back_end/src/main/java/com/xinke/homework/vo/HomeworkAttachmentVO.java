package com.xinke.homework.vo;

import com.xinke.homework.entity.HomeworkAttachment;
import com.xinke.homework.entity.HomeworkContentAttachment;
import java.time.LocalDateTime;

public record HomeworkAttachmentVO(
        String id,
        String fileName,
        String contentType,
        Long sizeBytes,             // 文件大小
        String fileKind,            // 文件类型
        boolean previewable,        // 是否可预览 此处因为多次修改，其值已不可信
        boolean downloadable,       // 是否可下载
        String previewUrl,
        String downloadUrl,
        LocalDateTime createdAt
) {

    /**
     * 将HomeworkAttachment转换为HomeworkAttachmentVO
     */
    public static HomeworkAttachmentVO of(HomeworkAttachment attachment) {
        String fileKind = detectFileKind(attachment.getOriginalName(), attachment.getContentType());
        String baseUrl = "/courses/" + attachment.getCourseId()
                + "/homeworks/" + attachment.getHomeworkId()
                + "/submissions/" + attachment.getSubmissionId()
                + "/attachments/" + attachment.getId();
        boolean previewable = isPreviewable(fileKind);
        return new HomeworkAttachmentVO(
                attachment.getId(),
                attachment.getOriginalName(),
                attachment.getContentType(),
                attachment.getSizeBytes(),
                fileKind,
                previewable,
                true,
                previewable ? baseUrl + "/preview" : null,
                baseUrl + "/download",
                attachment.getCreatedAt()
        );
    }

    /**
     * 将HomeworkContentAttachment转换为HomeworkAttachmentVO
     */
    public static HomeworkAttachmentVO ofContent(HomeworkContentAttachment attachment) {
        String fileKind = detectFileKind(attachment.getOriginalName(), attachment.getContentType());
        String baseUrl = "/courses/" + attachment.getCourseId()
                + "/homeworks/" + attachment.getHomeworkId()
                + "/attachments/" + attachment.getId();
        boolean previewable = isPreviewable(fileKind);
        return new HomeworkAttachmentVO(
                attachment.getId(),
                attachment.getOriginalName(),
                attachment.getContentType(),
                attachment.getSizeBytes(),
                fileKind,
                previewable,
                true,
                previewable ? baseUrl + "/preview" : null,
                baseUrl + "/download",
                attachment.getCreatedAt()
        );
    }

    /**
     * 检查文件类型
     */
    private static String detectFileKind(String fileName, String contentType) {
        String normalizedName = fileName == null ? "" : fileName.toLowerCase();
        String normalizedContentType = contentType == null ? "" : contentType.toLowerCase();
        if (normalizedName.endsWith(".svg") || "image/svg+xml".equals(normalizedContentType)) return "other";
        if (normalizedContentType.startsWith("image/")
                || normalizedName.endsWith(".png")
                || normalizedName.endsWith(".jpg")
                || normalizedName.endsWith(".jpeg")
                || normalizedName.endsWith(".gif")
                || normalizedName.endsWith(".webp")
                || normalizedName.endsWith(".bmp")) return "image";
        if (normalizedName.endsWith(".txt") || normalizedContentType.startsWith("text/plain")) return "text";
        if (normalizedName.endsWith(".pdf") || "application/pdf".equalsIgnoreCase(contentType)) return "pdf";
        if (normalizedName.endsWith(".docx")) return "docx";
        if (normalizedName.endsWith(".doc")) return "doc";
        if (normalizedName.endsWith(".zip") || "application/zip".equalsIgnoreCase(contentType)) return "zip";
        return "other";
    }

    private static boolean isPreviewable(String fileKind) {
        return "image".equals(fileKind)
                || "text".equals(fileKind)
                || "pdf".equals(fileKind)
                || "doc".equals(fileKind)
                || "docx".equals(fileKind);
    }
}
