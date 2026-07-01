package com.xinke.auth.service.impl;

import com.xinke.auth.vo.ImageCaptchaVO;
import com.xinke.common.enums.ResponseCode;
import com.xinke.common.exception.BusinessException;
import com.xinke.config.AuthProperties;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.FontMetrics;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.Base64;
import java.util.Iterator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import javax.imageio.ImageIO;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class ImageCaptchaServiceImpl {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int WIDTH = 128;
    private static final int HEIGHT = 42;
    private static final String IMAGE_PREFIX = "data:image/png;base64,";
    private static final char[] ALPHA_NUMERIC = "1234567890ABCDEFGHJKLMNPQRSTUVWXYZ".toCharArray();

    private final AuthProperties authProperties;
    private final Map<String, CaptchaEntry> captchaStore = new ConcurrentHashMap<>(); // 图形验证码的缓存

    public ImageCaptchaServiceImpl(AuthProperties authProperties) {
        this.authProperties = authProperties;
    }

    /**
     * 生成图形验证码
     */
    public ImageCaptchaVO generate() {
        clearExpired();
        String captchaId = UUID.randomUUID().toString();
        String code = alphaNumericCode(authProperties.getImageCaptchaLength());
        LocalDateTime expireAt = LocalDateTime.now().plusMinutes(authProperties.getImageCaptchaExpireMinutes());
        captchaStore.put(captchaId, new CaptchaEntry(code, expireAt));
        return new ImageCaptchaVO(captchaId, IMAGE_PREFIX + renderImage(code), authProperties.getImageCaptchaExpireMinutes() * 60);
    }

    /**
     * 验证图形验证码
     */
    public void verify(String captchaId, String captchaCode) {
        if (!StringUtils.hasText(captchaId) || !StringUtils.hasText(captchaCode)) {
            throw new BusinessException(ResponseCode.VALIDATION_FAILED, "图形验证码不能为空");
        }
        clearExpired();
        CaptchaEntry captchaEntry = captchaStore.remove(captchaId.trim());
        if (captchaEntry == null || captchaEntry.expireAt().isBefore(LocalDateTime.now())) {
            throw new BusinessException(ResponseCode.VALIDATION_FAILED, "图形验证码已过期");
        }
        if (!captchaEntry.code().equalsIgnoreCase(captchaCode.trim())) {
            throw new BusinessException(ResponseCode.VALIDATION_FAILED, "图形验证码错误");
        }
    }

    /**
     * 根据验证码生成最终图片
     * 通过AI生成
     */
    private String renderImage(String code) {
        BufferedImage image = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = image.createGraphics();
        try {
            graphics.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
            graphics.setColor(new Color(248, 251, 255));
            graphics.fillRect(0, 0, WIDTH, HEIGHT);
            drawNoise(graphics);            // 绘制噪音背景
            drawCode(graphics, code);       // 绘制验证码数字
            ByteArrayOutputStream outputStream = new ByteArrayOutputStream();
            ImageIO.write(image, "png", outputStream);
            return Base64.getEncoder().encodeToString(outputStream.toByteArray());
        } catch (IOException exception) {
            throw new BusinessException(ResponseCode.INTERNAL_ERROR, "图形验证码生成失败");
        } finally {
            graphics.dispose();
        }
    }

    /**
     *  绘制噪音
     */
    private void drawNoise(Graphics2D graphics) {
        for (int i = 0; i < 8; i++) {
            graphics.setColor(randomMutedColor());
            graphics.setStroke(new BasicStroke(1.2f));
            int x1 = RANDOM.nextInt(WIDTH);
            int y1 = RANDOM.nextInt(HEIGHT);
            int x2 = RANDOM.nextInt(WIDTH);
            int y2 = RANDOM.nextInt(HEIGHT);
            graphics.drawLine(x1, y1, x2, y2);
        }
        for (int i = 0; i < 28; i++) {
            graphics.setColor(randomMutedColor());
            graphics.fillOval(RANDOM.nextInt(WIDTH), RANDOM.nextInt(HEIGHT), 2, 2);
        }
    }

    /**
     * 在图片中绘制验证字符
     */
    private void drawCode(Graphics2D graphics, String code) {
        Font font = new Font(Font.SANS_SERIF, Font.BOLD, 28);
        graphics.setFont(font);
        FontMetrics metrics = graphics.getFontMetrics();
        int charWidth = WIDTH / code.length();
        int baseline = (HEIGHT - metrics.getHeight()) / 2 + metrics.getAscent();
        for (int i = 0; i < code.length(); i++) {
            graphics.setColor(randomStrongColor());
            double angle = Math.toRadians(RANDOM.nextInt(25) - 12);
            int x = i * charWidth + 9 + RANDOM.nextInt(4);
            int y = baseline + RANDOM.nextInt(5) - 2;
            graphics.rotate(angle, x, y);
            graphics.drawString(String.valueOf(code.charAt(i)), x, y);
            graphics.rotate(-angle, x, y);
        }
    }

    private Color randomMutedColor() {
        return new Color(150 + RANDOM.nextInt(70), 165 + RANDOM.nextInt(60), 185 + RANDOM.nextInt(50));
    }

    private Color randomStrongColor() {
        return new Color(20 + RANDOM.nextInt(70), 70 + RANDOM.nextInt(80), 130 + RANDOM.nextInt(90));
    }

    /**
     * 清除图形验证码缓存
     */
    private void clearExpired() {
        LocalDateTime now = LocalDateTime.now();
        Iterator<Map.Entry<String, CaptchaEntry>> iterator = captchaStore.entrySet().iterator();
        // 遍历所有图形验证码验证是否过期
        while (iterator.hasNext()) {
            Map.Entry<String, CaptchaEntry> entry = iterator.next();
            if (entry.getValue().expireAt().isBefore(now)) {
                iterator.remove();
            }
        }
    }

    private record CaptchaEntry(String code, LocalDateTime expireAt) {
    }

    /**
     * 生成验证码文本/数字
     * @param length
     * @return
     */
    public static String alphaNumericCode(int length) {
        if (length < 1 || length > 10) {
            throw new IllegalArgumentException("验证码长度必须在1到10位之间");
        }
        StringBuilder builder = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            builder.append(ALPHA_NUMERIC[RANDOM.nextInt(ALPHA_NUMERIC.length)]);
        }
        return builder.toString();
    }
}
