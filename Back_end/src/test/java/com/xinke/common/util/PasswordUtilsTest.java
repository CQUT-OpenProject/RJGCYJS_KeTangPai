package com.xinke.common.util;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PasswordUtilsTest {

    @Test
    void hashProducesConsistentResult() {
        String hash1 = PasswordUtils.hash("admin", "password123");
        String hash2 = PasswordUtils.hash("admin", "password123");
        assertThat(hash1).isEqualTo(hash2);
    }

    @Test
    void hashProducesDifferentResultForDifferentAccounts() {
        String hash1 = PasswordUtils.hash("user1", "password");
        String hash2 = PasswordUtils.hash("user2", "password");
        assertThat(hash1).isNotEqualTo(hash2);
    }

    @Test
    void hashProducesDifferentResultForDifferentPasswords() {
        String hash1 = PasswordUtils.hash("user", "password1");
        String hash2 = PasswordUtils.hash("user", "password2");
        assertThat(hash1).isNotEqualTo(hash2);
    }

    @Test
    void hashReturnsHexString() {
        String hash = PasswordUtils.hash("user", "pass");
        assertThat(hash).matches("[0-9a-f]+");
        assertThat(hash).hasSize(64); // SHA-256 produces 64 hex chars
    }

    @Test
    void matchesReturnsTrueForCorrectPassword() {
        String hash = PasswordUtils.hash("student01", "mypassword");
        assertThat(PasswordUtils.matches("student01", "mypassword", hash)).isTrue();
    }

    @Test
    void matchesReturnsFalseForWrongPassword() {
        String hash = PasswordUtils.hash("student01", "mypassword");
        assertThat(PasswordUtils.matches("student01", "wrongpassword", hash)).isFalse();
    }

    @Test
    void matchesReturnsFalseForWrongAccount() {
        String hash = PasswordUtils.hash("student01", "mypassword");
        assertThat(PasswordUtils.matches("student02", "mypassword", hash)).isFalse();
    }
}
