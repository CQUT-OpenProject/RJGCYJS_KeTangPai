package com.xinke.common.util;

import java.security.SecureRandom;

public final class VerificationCodeUtils {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final char[] ALPHA_NUMERIC = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ".toCharArray();

    private VerificationCodeUtils() {
    }

    public static String numericCode(int length) {
        if (length < 1 || length > 10) {
            throw new IllegalArgumentException("验证码长度必须在1到10位之间");
        }
        StringBuilder builder = new StringBuilder(length);
        for (int i = 0; i < length; i++) {
            builder.append(RANDOM.nextInt(10));
        }
        return builder.toString();
    }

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
