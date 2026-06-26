# XinKe Backend

Spring Boot 后端基础工程。

## 当前已完成

- 统一响应结构 `ApiResponse`
- 分页响应结构 `PageResponse`
- 统一错误码 `ResponseCode`
- 业务异常 `BusinessException`
- 全局异常处理 `GlobalExceptionHandler`
- Controller 返回值统一包装 `ApiResponseAdvice`
- MyBatis-Plus 分页配置
- 数据库连接配置读取与生命周期辅助 `DatabaseLifecycleManager`
- MySQL 建表 SQL：`src/main/resources/db/schema.sql`

## 配置

数据库连接通过配置文件和环境变量读取：

```yaml
spring:
  datasource:
    url: ${DB_URL:jdbc:mysql://localhost:3306/xinke?useUnicode=true&characterEncoding=utf8&serverTimezone=Asia/Shanghai}
    username: ${DB_USERNAME:root}
    password: ${DB_PASSWORD:}
```

业务代码不要手动创建数据库连接，统一使用 Spring `DataSource`、MyBatis-Plus Mapper 和事务管理。

