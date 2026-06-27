package com.xinke.homework.vo;

import com.xinke.homework.entity.HomeworkAttachment;
import java.time.LocalDateTime;

public record HomeworkAttachmentVO(
        String id,
        String fileName,
        String contentType,
        Long sizeBytes,
        String fileKind,
        boolean previewable,
        boolean downloadable,
        String previewUrl,
        String downloadUrl,
        LocalDateTime createdAt
) {
    public static HomeworkAttachmentVO of(HomeworkAttachment attachment) {
        String fileKind = detectFileKind(attachment.getOriginalName(), attachment.getContentType());
        String baseUrl = "/courses/" + attachment.getCourseId()
                + "/homeworks/" + attachment.getHomeworkId()
                + "/submissions/" + attachment.getSubmissionId()
                + "/attachments/" + attachment.getId();
        boolean previewable = "pdf".equals(fileKind) || "doc".equals(fileKind) || "docx".equals(fileKind);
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

    private static String detectFileKind(String fileName, String contentType) {
        String normalizedName = fileName == null ? "" : fileName.toLowerCase();
        if (normalizedName.endsWith(".pdf") || "application/pdf".equalsIgnoreCase(contentType)) return "pdf";
        if (normalizedName.endsWith(".docx")) return "docx";
        if (normalizedName.endsWith(".doc")) return "doc";
        if (normalizedName.endsWith(".zip") || "application/zip".equalsIgnoreCase(contentType)) return "zip";
        return "other";
    }
}
