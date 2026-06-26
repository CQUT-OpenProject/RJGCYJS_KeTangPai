package com.xinke;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(properties = {
        "app.database.lifecycle-check-enabled=false"
})
class XinkeApplicationTests {

    @Test
    void contextLoads() {
    }
}

