package com.xinke;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class XinkeApplication {

    public static void main(String[] args) {
        SpringApplication.run(XinkeApplication.class, args);
    }
}

