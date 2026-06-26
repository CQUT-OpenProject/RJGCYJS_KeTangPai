package com.xinke.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.database")
public class DatabaseProperties {

    private boolean lifecycleCheckEnabled = true;

    public boolean isLifecycleCheckEnabled() {
        return lifecycleCheckEnabled;
    }

    public void setLifecycleCheckEnabled(boolean lifecycleCheckEnabled) {
        this.lifecycleCheckEnabled = lifecycleCheckEnabled;
    }
}

