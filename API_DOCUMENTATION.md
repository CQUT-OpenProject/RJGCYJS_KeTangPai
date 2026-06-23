# 课堂派 API 接口文档

> 版本：v1.0  
> Base URL：`https://api.ketangpai.example.com/api/v1`  
> 鉴权方式：Bearer Token（`Authorization: Bearer <token>`）  
> 通用响应格式：JSON

---

## 目录

1. [通用约定](#1-通用约定)
2. [数据库设计](#2-数据库设计)
3. [API 接口列表](#3-api-接口列表)
   - 3.1 认证模块
   - 3.2 课程模块
   - 3.3 课堂互动模块
   - 3.4 学情分析模块
   - 3.5 用户/通知模块
   - 3.6 公共模块
4. [师生数据互通流程](#4-师生数据互通流程)

---

## 1. 通用约定

### 1.1 通用响应格式

**成功响应：**

```json
{
  "code": 200,
  "message": "success",
  "data": { ... }
}
```

**错误响应：**

```json
{
  "code": 401,
  "message": "未认证或Token已过期",
  "data": null
}
```

### 1.2 错误码表

| code | 含义 | 说明 |
|------|------|------|
| 200 | 成功 | 请求处理成功 |
| 400 | 参数错误 | 请求参数缺失或格式不正确 |
| 401 | 未认证 | 未提供 Token 或 Token 已过期 |
| 403 | 无权限 | 已认证但无权访问该资源 |
| 404 | 未找到 | 请求的资源不存在 |
| 409 | 冲突 | 资源已存在或状态冲突（如加课码已被使用） |
| 422 | 验证失败 | 请求格式正确但语义验证不通过 |
| 500 | 服务器错误 | 内部异常 |

### 1.3 分页参数约定

所有列表类接口支持以下查询参数：

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| page | int | 1 | 页码，从1开始 |
| pageSize | int | 20 | 每页数量 |

分页响应格式：

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [ ... ],
    "total": 100,
    "page": 1,
    "pageSize": 20,
    "totalPages": 5
  }
}
```

### 1.4 日期时间格式

所有日期时间字段统一使用 ISO 8601 格式：`2025-07-15T14:30:00Z`

---

## 2. 数据库设计

### 2.1 ER 关系图

```mermaid
graph TD
    users --> course_members
    courses --> course_members
    courses --> course_chapters
    courses --> course_activities
    courses --> notifications
    courses --> attendance_records
    courses --> grades
    course_chapters --> course_activities
    users --> messages
    users --> feedback
    users --> sms_codes
    courses --> news
```

### 2.2 表结构定义

#### 2.2.1 `users` 用户表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 用户唯一ID (UUID) |
| name | VARCHAR(50) | NOT NULL | 用户姓名 |
| account | VARCHAR(50) | NOT NULL, UNIQUE | 登录账号 |
| password | VARCHAR(255) | NOT NULL | 密码哈希 (bcrypt) |
| role | ENUM('teacher','student') | NOT NULL | 角色 |
| avatar | VARCHAR(255) | DEFAULT NULL | 头像URL |
| school | VARCHAR(100) | DEFAULT NULL | 学校/单位 |
| phone | VARCHAR(20) | DEFAULT NULL, UNIQUE | 手机号 |
| email | VARCHAR(100) | DEFAULT NULL | 邮箱 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 注册时间 |
| updated_at | DATETIME | NOT NULL, DEFAULT NOW ON UPDATE | 更新时间 |

```sql
CREATE TABLE users (
  id          VARCHAR(36) PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  account     VARCHAR(50) NOT NULL UNIQUE,
  password    VARCHAR(255) NOT NULL,
  role        ENUM('teacher','student') NOT NULL,
  avatar      VARCHAR(255),
  school      VARCHAR(100),
  phone       VARCHAR(20) UNIQUE,
  email       VARCHAR(100),
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_phone (phone),
  INDEX idx_users_role (role)
);
```

#### 2.2.2 `courses` 课程表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 课程唯一ID (UUID) |
| name | VARCHAR(100) | NOT NULL | 课程名称 |
| class_info | VARCHAR(100) | DEFAULT NULL | 班级信息 |
| join_code | CHAR(6) | NOT NULL, UNIQUE | 加课码（6位大写字母+数字） |
| instructor_id | VARCHAR(36) | NOT NULL, FK→users.id | 教师ID |
| instructor_name | VARCHAR(50) | NOT NULL | 教师姓名（冗余字段） |
| semester | VARCHAR(50) | NOT NULL | 学期，如 "2025-2026 第二学期" |
| type | ENUM('mixed','student','teacher') | NOT NULL, DEFAULT 'mixed' | 课程类型 |
| status | ENUM('active','archived') | NOT NULL, DEFAULT 'active' | 状态 |
| description | TEXT | DEFAULT NULL | 课程描述 |
| schedule | VARCHAR(255) | DEFAULT NULL | 上课时间安排 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 创建时间 |
| updated_at | DATETIME | NOT NULL, DEFAULT NOW ON UPDATE | 更新时间 |

```sql
CREATE TABLE courses (
  id              VARCHAR(36) PRIMARY KEY,
  name            VARCHAR(100) NOT NULL,
  class_info      VARCHAR(100),
  join_code       CHAR(6) NOT NULL UNIQUE,
  instructor_id   VARCHAR(36) NOT NULL,
  instructor_name VARCHAR(50) NOT NULL,
  semester        VARCHAR(50) NOT NULL,
  type            ENUM('mixed','student','teacher') NOT NULL DEFAULT 'mixed',
  status          ENUM('active','archived') NOT NULL DEFAULT 'active',
  description     TEXT,
  schedule        VARCHAR(255),
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (instructor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_courses_instructor (instructor_id),
  INDEX idx_courses_join_code (join_code),
  INDEX idx_courses_status (status)
);
```

#### 2.2.3 `course_members` 课程成员表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 记录ID |
| course_id | VARCHAR(36) | NOT NULL, FK→courses.id | 课程ID |
| user_id | VARCHAR(36) | NOT NULL, FK→users.id | 用户ID |
| role | ENUM('teacher','assistant','student') | NOT NULL, DEFAULT 'student' | 成员角色 |
| is_pinned | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否置顶 |
| display_order | INT | NOT NULL, DEFAULT 0 | 排序权重 |
| joined_at | DATETIME | NOT NULL, DEFAULT NOW | 加入时间 |

```sql
CREATE TABLE course_members (
  id            VARCHAR(36) PRIMARY KEY,
  course_id     VARCHAR(36) NOT NULL,
  user_id       VARCHAR(36) NOT NULL,
  role          ENUM('teacher','assistant','student') NOT NULL DEFAULT 'student',
  is_pinned     BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT NOT NULL DEFAULT 0,
  joined_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE KEY uk_course_user (course_id, user_id),
  INDEX idx_members_user (user_id),
  INDEX idx_members_pinned (course_id, is_pinned)
);
```

#### 2.2.4 `course_chapters` 课程章节表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 章节ID |
| course_id | VARCHAR(36) | NOT NULL, FK→courses.id | 课程ID |
| title | VARCHAR(100) | NOT NULL | 章节标题 |
| display_order | INT | NOT NULL, DEFAULT 0 | 排序权重 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 创建时间 |

```sql
CREATE TABLE course_chapters (
  id            VARCHAR(36) PRIMARY KEY,
  course_id     VARCHAR(36) NOT NULL,
  title         VARCHAR(100) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  INDEX idx_chapters_course (course_id, display_order)
);
```

#### 2.2.5 `course_activities` 课程活动表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 活动ID |
| course_id | VARCHAR(36) | NOT NULL, FK→courses.id | 课程ID |
| chapter_id | VARCHAR(36) | DEFAULT NULL, FK→course_chapters.id | 章节ID |
| title | VARCHAR(100) | NOT NULL | 活动标题 |
| type | ENUM('courseware','homework','material','interaction') | NOT NULL | 活动类型 |
| content | TEXT | DEFAULT NULL | 活动内容 |
| display_order | INT | NOT NULL, DEFAULT 0 | 排序权重 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 创建时间 |

```sql
CREATE TABLE course_activities (
  id            VARCHAR(36) PRIMARY KEY,
  course_id     VARCHAR(36) NOT NULL,
  chapter_id    VARCHAR(36),
  title         VARCHAR(100) NOT NULL,
  type          ENUM('courseware','homework','material','interaction') NOT NULL,
  content       TEXT,
  display_order INT NOT NULL DEFAULT 0,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (chapter_id) REFERENCES course_chapters(id) ON DELETE SET NULL,
  INDEX idx_activities_course (course_id, display_order),
  INDEX idx_activities_chapter (chapter_id)
);
```

#### 2.2.6 `notifications` 通知表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 通知ID |
| user_id | VARCHAR(36) | NOT NULL, FK→users.id | 接收人ID |
| course_id | VARCHAR(36) | DEFAULT NULL, FK→courses.id | 关联课程ID |
| title | VARCHAR(100) | NOT NULL | 标题 |
| content | TEXT | NOT NULL | 内容 |
| type | ENUM('system','course','assignment','announcement') | NOT NULL, DEFAULT 'system' | 通知类型 |
| is_read | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否已读 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 创建时间 |

```sql
CREATE TABLE notifications (
  id         VARCHAR(36) PRIMARY KEY,
  user_id    VARCHAR(36) NOT NULL,
  course_id  VARCHAR(36),
  title      VARCHAR(100) NOT NULL,
  content    TEXT NOT NULL,
  type       ENUM('system','course','assignment','announcement') NOT NULL DEFAULT 'system',
  is_read    BOOLEAN NOT NULL DEFAULT FALSE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  INDEX idx_notif_user_read (user_id, is_read),
  INDEX idx_notif_created (created_at)
);
```

#### 2.2.7 `messages` 私信表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 消息ID |
| sender_id | VARCHAR(36) | NOT NULL, FK→users.id | 发送人ID |
| receiver_id | VARCHAR(36) | NOT NULL, FK→users.id | 接收人ID |
| content | TEXT | NOT NULL | 消息内容 |
| is_read | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否已读 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 发送时间 |

```sql
CREATE TABLE messages (
  id          VARCHAR(36) PRIMARY KEY,
  sender_id   VARCHAR(36) NOT NULL,
  receiver_id VARCHAR(36) NOT NULL,
  content     TEXT NOT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_msg_receiver_read (receiver_id, is_read)
);
```

#### 2.2.8 `attendance_records` 考勤记录表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 记录ID |
| course_id | VARCHAR(36) | NOT NULL, FK→courses.id | 课程ID |
| student_id | VARCHAR(36) | NOT NULL, FK→users.id | 学生ID |
| student_name | VARCHAR(50) | NOT NULL | 学生姓名（冗余） |
| date | DATE | NOT NULL | 考勤日期 |
| status | ENUM('present','absent','late','excused') | NOT NULL, DEFAULT 'absent' | 出勤状态 |
| method | ENUM('qrcode','code','gps') | NOT NULL | 签到方式 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 记录时间 |

```sql
CREATE TABLE attendance_records (
  id           VARCHAR(36) PRIMARY KEY,
  course_id    VARCHAR(36) NOT NULL,
  student_id   VARCHAR(36) NOT NULL,
  student_name VARCHAR(50) NOT NULL,
  date         DATE NOT NULL,
  status       ENUM('present','absent','late','excused') NOT NULL DEFAULT 'absent',
  method       ENUM('qrcode','code','gps') NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_attend_course_date (course_id, date),
  INDEX idx_attend_student (student_id)
);
```

#### 2.2.9 `grades` 成绩表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 记录ID |
| course_id | VARCHAR(36) | NOT NULL, FK→courses.id | 课程ID |
| student_id | VARCHAR(36) | NOT NULL, FK→users.id | 学生ID |
| student_name | VARCHAR(50) | NOT NULL | 学生姓名（冗余） |
| type | ENUM('homework','exam','interaction','final') | NOT NULL | 成绩类型 |
| score | DECIMAL(5,1) | NOT NULL | 得分 |
| total | DECIMAL(5,1) | NOT NULL, DEFAULT 100 | 满分 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 录入时间 |

```sql
CREATE TABLE grades (
  id           VARCHAR(36) PRIMARY KEY,
  course_id    VARCHAR(36) NOT NULL,
  student_id   VARCHAR(36) NOT NULL,
  student_name VARCHAR(50) NOT NULL,
  type         ENUM('homework','exam','interaction','final') NOT NULL,
  score        DECIMAL(5,1) NOT NULL,
  total        DECIMAL(5,1) NOT NULL DEFAULT 100,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_grades_course (course_id),
  INDEX idx_grades_student (student_id)
);
```

#### 2.2.10 `news` 新闻/公告表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 新闻ID |
| title | VARCHAR(200) | NOT NULL | 标题 |
| content | TEXT | NOT NULL | 正文内容 |
| image_url | VARCHAR(255) | DEFAULT NULL | 封面图URL |
| date | DATE | NOT NULL | 发布日期 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 创建时间 |

```sql
CREATE TABLE news (
  id         VARCHAR(36) PRIMARY KEY,
  title      VARCHAR(200) NOT NULL,
  content    TEXT NOT NULL,
  image_url  VARCHAR(255),
  date       DATE NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_news_date (date)
);
```

#### 2.2.11 `feedback` 反馈表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 反馈ID |
| user_id | VARCHAR(36) | NOT NULL, FK→users.id | 提交人ID |
| content | TEXT | NOT NULL | 反馈内容 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 提交时间 |

```sql
CREATE TABLE feedback (
  id         VARCHAR(36) PRIMARY KEY,
  user_id    VARCHAR(36) NOT NULL,
  content    TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### 2.2.12 `sms_codes` 短信验证码表

| 字段名 | 类型 | 约束 | 说明 |
|--------|------|------|------|
| id | VARCHAR(36) | PK | 记录ID |
| phone | VARCHAR(20) | NOT NULL | 手机号 |
| code | VARCHAR(6) | NOT NULL | 验证码 |
| type | ENUM('login','register','reset') | NOT NULL | 用途 |
| is_used | BOOLEAN | NOT NULL, DEFAULT FALSE | 是否已使用 |
| expire_at | DATETIME | NOT NULL | 过期时间 |
| created_at | DATETIME | NOT NULL, DEFAULT NOW | 发送时间 |

```sql
CREATE TABLE sms_codes (
  id         VARCHAR(36) PRIMARY KEY,
  phone      VARCHAR(20) NOT NULL,
  code       VARCHAR(6) NOT NULL,
  type       ENUM('login','register','reset') NOT NULL,
  is_used    BOOLEAN NOT NULL DEFAULT FALSE,
  expire_at  DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sms_phone_type (phone, type, is_used)
);
```

---

## 3. API 接口列表

### 3.1 认证模块

#### POST `/auth/login` 用户登录

**请求体：**

```json
{
  "loginType": "account",
  "account": "teacher01",
  "password": "123456"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| loginType | string | 是 | 登录方式：`account` / `sms` / `wechat` |
| account | string | loginType=account时必填 | 账号 |
| password | string | loginType=account时必填 | 密码 |
| phone | string | loginType=sms时必填 | 手机号 |
| code | string | loginType=sms时必填 | 短信验证码 |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "user": {
      "id": "a1b2c3d4-...",
      "name": "邢欣来",
      "role": "teacher",
      "avatar": "/assets/teacher-avatar.png",
      "school": "示范大学",
      "phone": "13800138000",
      "email": "teacher@example.com"
    }
  }
}
```

**错误码：** 400（参数错误）、401（账号或密码错误）、404（用户不存在）

---

#### POST `/auth/register` 用户注册

**请求体：**

```json
{
  "account": "student001",
  "password": "123456",
  "role": "student",
  "name": "张三",
  "school": "示范大学",
  "code": "123456"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| account | string | 是 | 登录账号 |
| password | string | 是 | 密码 |
| role | string | 是 | 角色：`teacher` / `student` |
| name | string | 是 | 姓名 |
| school | string | 是 | 学校 |
| code | string | 是 | 短信验证码 |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

**错误码：** 400（参数错误）、409（账号或手机号已存在）、422（验证码错误）

---

#### POST `/auth/sms/send` 发送短信验证码

**请求体：**

```json
{
  "phone": "13800138000",
  "type": "register"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| phone | string | 是 | 手机号 |
| type | string | 是 | 用途：`login` / `register` / `reset` |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "expireIn": 300 }
}
```

**错误码：** 400（手机号格式错误）、429（发送频率限制）

---

#### POST `/auth/logout` 退出登录

**请求头：** `Authorization: Bearer <token>`

**请求体：** 无

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

---

#### GET `/auth/profile` 获取个人信息

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "a1b2c3d4-...",
    "name": "邢欣来",
    "role": "teacher",
    "avatar": "/assets/teacher-avatar.png",
    "school": "示范大学",
    "phone": "13800138000",
    "email": "teacher@example.com"
  }
}
```

**错误码：** 401（未认证）

---

#### POST `/auth/password/reset` 重置密码

**请求体：**

```json
{
  "account": "teacher01",
  "code": "123456",
  "newPassword": "newpass789"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| account | string | 是 | 账号或手机号 |
| code | string | 是 | 短信验证码 |
| newPassword | string | 是 | 新密码 |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

**错误码：** 400（参数错误）、422（验证码错误或已过期）、404（用户不存在）

---

### 3.2 课程模块

#### POST `/courses/create` 创建课程（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "name": "熟悉 互动课堂",
  "classInfo": "互动课堂实践课程",
  "semester": "2025-2026 第二学期",
  "type": "teacher"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| name | string | 是 | 课程名称 |
| classInfo | string | 否 | 班级信息 |
| semester | string | 是 | 学期 |
| type | string | 是 | 类型：`mixed` / `student` / `teacher` |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "course-uuid-001",
    "name": "熟悉 互动课堂",
    "classInfo": "互动课堂实践课程",
    "joinCode": "Y3ER74",
    "instructor": "邢欣来",
    "instructorId": "a1b2c3d4-...",
    "semester": "2025-2026 第二学期",
    "type": "teacher",
    "status": "active",
    "members": 1,
    "isPinned": false
  }
}
```

**说明：** 创建课程后，系统自动生成6位加课码 `joinCode`，教师自动成为课程成员（role=teacher）。学生可通过此加课码加入课程。

**错误码：** 400（参数错误）、401（未认证）、403（非教师角色）

---

#### POST `/courses/join` 加入课程（学生）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "joinCode": "Y3ER74"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| joinCode | string | 是 | 6位加课码 |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "course": {
      "id": "course-uuid-001",
      "name": "熟悉 互动课堂",
      "classInfo": "互动课堂实践课程",
      "joinCode": "Y3ER74",
      "instructor": "邢欣来",
      "instructorId": "a1b2c3d4-...",
      "semester": "2025-2026 第二学期",
      "type": "teacher",
      "status": "active",
      "members": 21,
      "isPinned": false
    },
    "role": "student"
  }
}
```

**说明：** 学生通过加课码加入教师创建的课程。加入后，教师端的课程成员数 +1，学生端课程列表同步显示该课程。

**错误码：** 400（加课码为空）、404（课程不存在）、409（已加入该课程）

---

#### GET `/courses/teaching` 获取我教的课程（教师）

**请求头：** `Authorization: Bearer <token>`

**查询参数：** `page`, `pageSize`（分页）、`search`（可选，按课程名搜索）

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "course-uuid-001",
        "name": "熟悉 互动课堂",
        "classInfo": "互动课堂实践课程",
        "joinCode": "Y3ER74",
        "instructor": "邢欣来",
        "instructorId": "a1b2c3d4-...",
        "semester": "2025-2026 第二学期",
        "type": "teacher",
        "status": "active",
        "members": 20,
        "isPinned": false
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1
  }
}
```

---

#### GET `/courses/learning` 获取我学的课程（学生）

**请求头：** `Authorization: Bearer <token>`

**查询参数：** `page`, `pageSize`、`search`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "course-uuid-002",
        "name": "高级Java开发技术",
        "classInfo": "124230201-02",
        "joinCode": "URFBKM",
        "instructor": "邢欣来",
        "instructorId": "teacher-uuid-002",
        "semester": "2025-2026 第二学期",
        "type": "mixed",
        "status": "active",
        "members": 45,
        "isPinned": true
      }
    ],
    "total": 6,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1
  }
}
```

**说明：** 返回学生已加入的所有课程（通过加课码加入的课程会出现在此列表中）。

---

#### GET `/courses/assisting` 获取我协助的课程

**请求头：** `Authorization: Bearer <token>`

**成功响应格式同 `/courses/teaching`**

---

#### GET `/courses/pinned` 获取置顶课程

**请求头：** `Authorization: Bearer <token>`

**成功响应格式同 `/courses/teaching`，仅返回 isPinned=true 的课程**

---

#### GET `/courses/archived` 获取归档课程

**请求头：** `Authorization: Bearer <token>`

**成功响应格式同 `/courses/teaching`，仅返回 status=archived 的课程**

---

#### GET `/courses/:courseId` 获取课程详情

**请求头：** `Authorization: Bearer <token>`

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| courseId | string | 课程ID |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "course-uuid-001",
    "name": "熟悉 互动课堂",
    "classInfo": "互动课堂实践课程",
    "joinCode": "Y3ER74",
    "instructor": "邢欣来",
    "instructorId": "a1b2c3d4-...",
    "semester": "2025-2026 第二学期",
    "type": "teacher",
    "status": "active",
    "members": 20,
    "isPinned": false,
    "description": "本课程涵盖互动课堂的核心理念与实践方法。",
    "schedule": "周一 1-2节 / 周三 3-4节"
  }
}
```

**错误码：** 403（非课程成员）、404（课程不存在）

---

#### PUT `/courses/:courseId` 更新课程信息（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体（部分更新，传哪些字段就更新哪些）：**

```json
{
  "name": "互动课堂（2025版）",
  "description": "更新后的课程描述"
}
```

**成功响应 (200)：** 返回更新后的完整 Course 对象

**错误码：** 403（非该课程教师）、404（课程不存在）

---

#### PUT `/courses/:courseId/pin` 置顶/取消置顶课程

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "pinned": true
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| pinned | boolean | 是 | true=置顶, false=取消置顶 |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

---

#### PUT `/courses/:courseId/archive` 归档课程（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：** 无

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

**说明：** 归档后课程不再出现在默认列表，可通过 `/courses/archived` 查看。

---

#### GET `/courses/:courseId/members` 获取课程成员列表

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "user-uuid-001",
      "name": "邢欣来",
      "role": "teacher",
      "avatar": "/assets/teacher-avatar.png",
      "joinedAt": "2025-02-15T10:00:00Z"
    },
    {
      "id": "user-uuid-002",
      "name": "张三",
      "role": "student",
      "avatar": "/assets/student-avatar.png",
      "joinedAt": "2025-02-16T08:30:00Z"
    }
  ]
}
```

---

#### PUT `/courses/sort` 批量排序课程

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "courseIds": ["course-uuid-003", "course-uuid-001", "course-uuid-002"]
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| courseIds | string[] | 是 | 按期望顺序排列的课程ID数组 |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

---

#### GET `/courses/:courseId/activities` 获取课程活动列表

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "activity-uuid-001",
      "courseId": "course-uuid-001",
      "title": "第一章 课堂活动 1",
      "type": "courseware",
      "content": "课件内容...",
      "order": 1,
      "createdAt": "2025-03-01T10:00:00Z"
    }
  ]
}
```

**说明：** 教师发布活动后，学生端课程详情页可立即看到。

---

#### POST `/courses/:courseId/chapters` 添加章节（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "title": "第一章 概述"
}
```

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "id": "chapter-uuid-001" }
}
```

---

#### POST `/courses/:courseId/contents` 添加课程内容（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "chapterId": "chapter-uuid-001",
  "title": "课件1：互动课堂导论",
  "type": "courseware"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| chapterId | string | 否 | 章节ID，不传则为独立活动 |
| title | string | 是 | 活动标题 |
| type | string | 是 | `courseware` / `homework` / `material` / `interaction` |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "id": "activity-uuid-002" }
}
```

---

#### GET `/courses/:courseId/calendar` 获取教学日历

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    { "date": "2025-03-01", "title": "第一章 课堂活动" },
    { "date": "2025-03-08", "title": "第二章 课堂活动" }
  ]
}
```

---

#### POST `/courses/:courseId/package` 打包下载课程资料

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "downloadUrl": "https://files.ketangpai.example.com/packages/course-uuid-001.zip" }
}
```

---

### 3.3 课堂互动模块

#### POST `/classrooms/start` 开始上课（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "courseId": "course-uuid-001"
}
```

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "classroomId": "classroom-uuid-001",
    "startTime": "2025-07-15T14:30:00Z"
  }
}
```

**说明：** 教师开始上课后，该课程的学生端会收到"课堂已开始"通知，可参与互动。

---

#### POST `/classrooms/:courseId/attendance` 发起考勤（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "method": "qrcode"
}
```

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| method | string | 是 | 签到方式：`qrcode` / `code` / `gps` |

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "attendanceId": "attendance-uuid-001" }
}
```

---

#### POST `/classrooms/:courseId/question` 发布提问（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "content": "请解释什么是OOP的封装特性？"
}
```

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "questionId": "question-uuid-001" }
}
```

**说明：** 教师发布提问后，学生端课堂页面实时收到问题，可提交回答。

---

#### POST `/classrooms/:courseId/rush` 发起抢答（教师）

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "question": "Java中HashMap的默认初始容量是多少？"
}
```

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "rushId": "rush-uuid-001" }
}
```

---

#### GET `/classrooms/:courseId/blackboard` 获取黑板内容

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "content": "黑板上的板书内容..." }
}
```

---

#### POST `/classrooms/:courseId/live` 开始直播（教师）

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "liveUrl": "https://live.ketangpai.example.com/room/course-uuid-001" }
}
```

---

#### POST `/classrooms/:courseId/record` 开始录屏（教师）

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "recordId": "record-uuid-001" }
}
```

---

### 3.4 学情分析模块

#### GET `/analytics/:courseId` 获取学情分析数据

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "courseId": "course-uuid-001",
    "totalStudents": 20,
    "averageScore": 82.5,
    "participationRate": 0.85,
    "masteryLevels": [
      { "topic": "Java基础", "level": 0.78 },
      { "topic": "面向对象", "level": 0.65 },
      { "topic": "集合框架", "level": 0.82 }
    ]
  }
}
```

---

#### GET `/analytics/:courseId/grades` 获取成绩列表

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "grade-uuid-001",
      "courseId": "course-uuid-001",
      "studentName": "张三",
      "type": "homework",
      "score": 90,
      "total": 100
    }
  ]
}
```

**说明：** 教师录入成绩后，学生端可在"成绩管理"Tab 查看自己的成绩。

---

#### GET `/analytics/:courseId/achievement` 获取课程达成度

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "completionRate": 0.75,
    "masteryLevel": 0.68
  }
}
```

---

#### GET `/analytics/:courseId/introduction` 获取课程介绍

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "description": "本课程涵盖互动课堂的核心理念与实践方法。",
    "objectives": ["理解互动课堂的基本概念", "掌握互动教学工具的使用"],
    "syllabus": "第一章 概述\n第二章 互动设计\n第三章 实践应用"
  }
}
```

---

#### GET `/analytics/:courseId/knowledge-graph` 获取知识图谱

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "courseId": "course-uuid-001",
    "nodes": [
      { "id": "node-1", "label": "Java基础", "mastery": 0.78 },
      { "id": "node-2", "label": "面向对象", "mastery": 0.65 }
    ],
    "edges": [
      { "source": "node-1", "target": "node-2", "relation": "前置知识" }
    ]
  }
}
```

---

### 3.5 用户/通知模块

#### GET `/user/notifications` 获取通知列表

**请求头：** `Authorization: Bearer <token>`

**查询参数：** `page`, `pageSize`、`type`（可选，按类型过滤）

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "notif-uuid-001",
        "title": "新课程通知",
        "content": "您已成功加入「高级Java开发技术」课程",
        "type": "course",
        "isRead": false,
        "createdAt": "2025-07-15T10:00:00Z"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1
  }
}
```

---

#### GET `/user/notifications/unread-count` 获取未读通知数

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "count": 5 }
}
```

---

#### GET `/user/todos` 获取待办事项

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "todo-uuid-001",
      "title": "提交《高级Java》课程作业",
      "type": "homework",
      "deadline": "2025-07-20T23:59:59Z",
      "status": "pending"
    }
  ]
}
```

---

#### GET `/user/messages` 获取私信列表

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "msg-uuid-001",
      "senderName": "邢欣来",
      "senderAvatar": "/assets/teacher-avatar.png",
      "content": "请本周内提交作业",
      "isRead": false,
      "createdAt": "2025-07-15T09:00:00Z"
    }
  ]
}
```

---

#### GET `/user/friends` 获取好友列表

**请求头：** `Authorization: Bearer <token>`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "id": "user-uuid-002",
      "name": "李四",
      "avatar": "/assets/avatar02.png",
      "online": true
    }
  ]
}
```

---

#### POST `/user/feedback` 提交反馈

**请求头：** `Authorization: Bearer <token>`

**请求体：**

```json
{
  "content": "希望增加课堂回放功能"
}
```

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": { "success": true }
}
```

---

### 3.6 公共模块

#### GET `/public/news` 获取新闻列表

**无需鉴权**

**查询参数：** `page`, `pageSize`

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "list": [
      {
        "id": "news-uuid-001",
        "title": "课堂派3.0全新发布",
        "content": "全新界面、更强互动...",
        "imageUrl": "/assets/news1.jpg",
        "date": "2025-07-01"
      }
    ],
    "total": 3,
    "page": 1,
    "pageSize": 20,
    "totalPages": 1
  }
}
```

---

#### GET `/public/news/:newsId` 获取新闻详情

**无需鉴权**

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": {
    "id": "news-uuid-001",
    "title": "课堂派3.0全新发布",
    "content": "全新界面、更强互动的课堂体验...",
    "imageUrl": "/assets/news1.jpg",
    "date": "2025-07-01"
  }
}
```

---

#### GET `/public/products` 获取产品矩阵信息

**无需鉴权**

**成功响应 (200)：**

```json
{
  "code": 200,
  "message": "success",
  "data": [
    {
      "name": "课堂派核心",
      "desc": ["一体化教学平台", "课件制作与共享"],
      "tags": ["核心产品", "教育"]
    },
    {
      "name": "智慧教研",
      "desc": ["AI驱动的教学研究", "虚拟教研室"],
      "tags": ["AI", "教研"]
    }
  ]
}
```

---

## 4. 师生数据互通流程

### 4.1 核心互通流程图

```mermaid
graph LR
    A[教师创建课程] --> B[系统生成加课码]
    B --> C[教师分享加课码给学生]
    C --> D[学生输入加课码加入课程]
    D --> E[双方课程列表同步更新]
    E --> F[教师发布活动/课件]
    F --> G[学生课程详情页可见]
    E --> H[教师开始上课]
    H --> I[学生参与课堂互动]
    E --> J[教师录入成绩]
    J --> K[学生查看成绩]
```

### 4.2 详细流程说明

#### 流程一：课程创建与加入

```
教师端                           后端服务                          学生端
  │                                │                                │
  │  POST /courses/create          │                                │
  │  {name, classInfo, semester}  │                                │
  │ ─────────────────────────────> │                                │
  │                                │  生成6位joinCode               │
  │                                │  写入courses表                 │
  │                                │  写入course_members表(教师)    │
  │  <─────────────────────────── │  返回Course+joinCode           │
  │                                │                                │
  │  教师看到加课码 Y3ER74         │                                │
  │  分享给学生（线下/微信等）     │                                │
  │                                │                                │
  │                                │  <─────────────────────────── │  POST /courses/join
  │                                │  {joinCode: "Y3ER74"}         │
  │                                │                                │
  │                                │  验证joinCode有效              │
  │                                │  写入course_members表(学生)    │
  │                                │  courses.members +1            │
  │                                │  发送通知给学生                │
  │                                │  ───────────────────────────> │  返回Course+role
  │                                │                                │  学生列表出现新课程
  │                                │                                │
  │  GET /courses/teaching         │                                │  GET /courses/learning
  │  members已更新为21人           │                                │  返回包含该课程
```

**关键点：**
- 加课码是师生互通的核心凭证，6位大写字母+数字组合
- 教师创建课程后自动成为成员（role=teacher）
- 学生加入后，教师端 `members` 字段自动 +1
- 学生加入后，`GET /courses/learning` 立即返回该课程
- 同一学生不能重复加入同一课程（409冲突）

#### 流程二：活动发布与查看

```
教师端                           后端服务                          学生端
  │                                │                                │
  │  POST /courses/:id/chapters    │                                │
  │  {title: "第一章"}             │                                │
  │ ─────────────────────────────> │                                │
  │                                │  写入course_chapters表         │
  │                                │                                │
  │  POST /courses/:id/contents    │                                │
  │  {chapterId, title, type}      │                                │
  │ ─────────────────────────────> │                                │
  │                                │  写入course_activities表      │
  │                                │  向课程所有学生发送通知        │
  │                                │  ───────────────────────────> │  收到新活动通知
  │                                │                                │
  │                                │  <─────────────────────────── │  GET /courses/:id/activities
  │                                │  返回活动列表                  │
  │                                │  ───────────────────────────> │  学生看到新活动
```

**关键点：**
- 教师添加章节和内容后，学生端课程详情页的"目录"Tab 可见
- 系统自动向课程所有学生成员推送通知
- 学生通过 `GET /courses/:courseId/activities` 获取活动列表

#### 流程三：课堂互动

```
教师端                           后端服务                          学生端
  │                                │                                │
  │  POST /classrooms/start        │                                │
  │  {courseId}                    │                                │
  │ ─────────────────────────────> │                                │
  │                                │  创建课堂会话                  │
  │                                │  WebSocket广播给学生           │
  │                                │  ───────────────────────────> │  收到"课堂已开始"
  │                                │                                │
  │  POST /classrooms/:id/question │                                │
  │  {content: "什么是封装?"}      │                                │
  │ ─────────────────────────────> │                                │
  │                                │  WebSocket推送问题给学生       │
  │                                │  ───────────────────────────> │  收到问题可回答
  │                                │                                │
  │  POST /classrooms/:id/         │                                │
  │    attendance {method}         │                                │
  │ ─────────────────────────────> │                                │
  │                                │  生成考勤码/二维码             │
  │                                │  ───────────────────────────> │  学生签到
  │                                │  记录attendance_records       │
```

**关键点：**
- 教师开始上课后，学生端通过 WebSocket 实时收到通知
- 提问、抢答、考勤等互动通过 WebSocket 推送给学生
- 学生回答和签到数据写入 attendance_records 表

#### 流程四：成绩管理

```
教师端                           后端服务                          学生端
  │                                │                                │
  │  POST /analytics/:id/grades    │                                │
  │  {studentId, type, score}      │  (此接口文档中未展开，          │
  │ ─────────────────────────────> │   后端需补充)                  │
  │                                │  写入grades表                  │
  │                                │  通知学生                      │
  │                                │  ───────────────────────────> │  收到成绩通知
  │                                │                                │
  │                                │  <─────────────────────────── │  GET /analytics/:id/grades
  │                                │  返回该学生可见的成绩          │
  │                                │  ───────────────────────────> │  学生查看成绩
```

**关键点：**
- 教师录入成绩后写入 `grades` 表
- 学生端 `GET /analytics/:courseId/grades` 仅返回自己的成绩
- 成绩类型包括：homework（作业）、exam（考试）、interaction（互动）、final（期末）

---

## 附录 A：前端 API 函数与后端接口对照表

| 前端函数 (api.ts) | HTTP Method | URL Path | 说明 |
|-------------------|-------------|----------|------|
| `login` | POST | `/auth/login` | 用户登录 |
| `register` | POST | `/auth/register` | 用户注册 |
| `sendSms` | POST | `/auth/sms/send` | 发送验证码 |
| `logout` | POST | `/auth/logout` | 退出登录 |
| `getProfile` | GET | `/auth/profile` | 获取个人信息 |
| `resetPassword` | POST | `/auth/password/reset` | 重置密码 |
| `createCourse` | POST | `/courses/create` | 创建课程 |
| `joinCourse` | POST | `/courses/join` | 加入课程 |
| `getTeachingCourses` | GET | `/courses/teaching` | 我教的课 |
| `getLearningCourses` | GET | `/courses/learning` | 我学的课 |
| `getAssistingCourses` | GET | `/courses/assisting` | 我协助的课 |
| `getPinnedCourses` | GET | `/courses/pinned` | 置顶课程 |
| `getArchivedCourses` | GET | `/courses/archived` | 归档课程 |
| `getCourseDetail` | GET | `/courses/:courseId` | 课程详情 |
| `updateCourse` | PUT | `/courses/:courseId` | 更新课程 |
| `togglePin` | PUT | `/courses/:courseId/pin` | 置顶/取消置顶 |
| `archiveCourse` | PUT | `/courses/:courseId/archive` | 归档课程 |
| `getCourseMembers` | GET | `/courses/:courseId/members` | 成员列表 |
| `sortCourses` | PUT | `/courses/sort` | 批量排序 |
| `getCourseActivities` | GET | `/courses/:courseId/activities` | 活动列表 |
| `addChapter` | POST | `/courses/:courseId/chapters` | 添加章节 |
| `addContent` | POST | `/courses/:courseId/contents` | 添加内容 |
| `getCourseCalendar` | GET | `/courses/:courseId/calendar` | 教学日历 |
| `downloadCoursePackage` | POST | `/courses/:courseId/package` | 打包下载 |
| `startClass` | POST | `/classrooms/start` | 开始上课 |
| `takeAttendance` | POST | `/classrooms/:courseId/attendance` | 发起考勤 |
| `askQuestion` | POST | `/classrooms/:courseId/question` | 发布提问 |
| `rushAnswer` | POST | `/classrooms/:courseId/rush` | 发起抢答 |
| `getBlackboard` | GET | `/classrooms/:courseId/blackboard` | 黑板内容 |
| `startLive` | POST | `/classrooms/:courseId/live` | 开始直播 |
| `startRecord` | POST | `/classrooms/:courseId/record` | 开始录屏 |
| `getAnalytics` | GET | `/analytics/:courseId` | 学情分析 |
| `getGrades` | GET | `/analytics/:courseId/grades` | 成绩列表 |
| `getAchievement` | GET | `/analytics/:courseId/achievement` | 课程达成度 |
| `getCourseIntroduction` | GET | `/analytics/:courseId/introduction` | 课程介绍 |
| `getKnowledgeGraph` | GET | `/analytics/:courseId/knowledge-graph` | 知识图谱 |
| `getNotifications` | GET | `/user/notifications` | 通知列表 |
| `getUnreadCount` | GET | `/user/notifications/unread-count` | 未读数 |
| `getTodos` | GET | `/user/todos` | 待办事项 |
| `getMessages` | GET | `/user/messages` | 私信列表 |
| `getFriends` | GET | `/user/friends` | 好友列表 |
| `submitFeedback` | POST | `/user/feedback` | 提交反馈 |
| `getNewsList` | GET | `/public/news` | 新闻列表 |
| `getNewsDetail` | GET | `/public/news/:newsId` | 新闻详情 |
| `getProducts` | GET | `/public/products` | 产品矩阵 |

---

## 附录 B：前端按钮 → API 函数对照表

### 首页按钮

| 按钮 | 调用的API函数 | 说明 |
|------|---------------|------|
| 立即体验 | — (路由跳转 `/#/login`) | 无需后端接口 |
| 了解更多 | — (锚点滚动) | 无需后端接口 |
| 了解详情 (×4) | `api.getProducts()` | 获取产品信息 |
| 查看全部 | `api.getProducts()` | 获取全部产品 |
| 了解详细 | — (路由跳转注册页) | 无需后端接口 |
| 立即注册 | — (路由跳转注册页) | 无需后端接口 |
| 申请试用 | `api.createCourse()` | 创建课程 |
| 查看详情 (×3) | `api.getNewsDetail(id)` | 获取新闻详情 |
| 联系课堂派 | — (弹窗) | 无需后端接口 |
| Footer links | — (路由跳转) | 无需后端接口 |

### 登录/注册按钮

| 按钮 | 调用的API函数 | 说明 |
|------|---------------|------|
| 忘记密码 | `api.resetPassword()` | 重置密码 |
| 发送验证码 | `api.sendSms(phone, type)` | 发送短信 |
| 账号登录 | `api.login({loginType:"account"})` | 账号密码登录 |
| 短信登录 | `api.login({loginType:"sms"})` | 短信验证码登录 |
| 获取验证码(注册) | `api.sendSms(phone, "register")` | 注册验证码 |
| 注册 | `api.register(formData)` | 用户注册 |
| 微信/QQ/微博登录 | `api.login({loginType:"wechat"})` | 第三方登录 |

### 教师主页按钮

| 按钮 | 调用的API函数 | 说明 |
|------|---------------|------|
| 更多 | `api.getProfile()` | 个人信息 |
| 通知 | `api.getNotifications()` | 通知列表 |
| 个人中心 | `api.getProfile()` | 个人信息 |
| 创建/加入课程 | `api.createCourse(params)` | 创建课程 |
| 归档管理 | `api.getArchivedCourses()` | 归档课程 |
| 课堂排序 | `api.sortCourses(courseIds)` | 批量排序 |
| ▼加课码 | — (clipboard复制) | 无需后端接口 |
| 置顶 | `api.togglePin(courseId, true)` | 置顶课程 |
| 更多操作 | `api.archiveCourse(courseId)` | 归档课程 |
| Rail: 待办 | `api.getTodos()` | 待办列表 |
| Rail: 私信 | `api.getMessages()` | 私信列表 |
| Rail: 好友 | `api.getFriends()` | 好友列表 |
| Rail: 反馈 | `api.submitFeedback("")` | 提交反馈 |

### 教师课程详情按钮

| 按钮 | 调用的API函数 | 说明 |
|------|---------------|------|
| 课程容量 | `api.getCourseDetail(courseId)` | 课程详情 |
| 课程设置 | `api.updateCourse(courseId, data)` | 更新课程 |
| 课堂评价 | `api.getCourseDetail(courseId)` | 课程详情 |
| 打包下载 | `api.downloadCoursePackage(courseId)` | 打包下载 |
| 成员管理 | `api.getCourseMembers(courseId)` | 成员列表 |
| 更换皮肤 | `api.getCourseDetail(courseId)` | 课程详情 |
| 学生视角 | `api.getCourseDetail(courseId)` | 课程详情 |
| 分享 & 评审 | `api.getCourseMembers(courseId)` | 成员列表 |
| 开始上课 | `api.startClass(courseId)` | 开始上课 |
| 教学日历 | `api.getCourseCalendar(courseId)` | 教学日历 |
| 编辑排序 | `api.sortCourses([])` | 批量排序 |
| 添加章节 | `api.addChapter(courseId, title)` | 添加章节 |
| 添加内容 | `api.addContent(courseId, ...)` | 添加内容 |
| 考勤 | `api.takeAttendance(courseId, "qrcode")` | 发起考勤 |
| 表现 | `api.getAnalytics(courseId)` | 学情分析 |
| 提问 | `api.askQuestion(courseId, content)` | 发布提问 |
| 抢答 | `api.rushAnswer(courseId, question)` | 发起抢答 |
| 黑板 | `api.getBlackboard(courseId)` | 黑板内容 |
| 直播 | `api.startLive(courseId)` | 开始直播 |
| 录屏 | `api.startRecord(courseId)` | 开始录屏 |

### 学生主页按钮

| 按钮 | 调用的API函数 | 说明 |
|------|---------------|------|
| 更多 | `api.getProfile()` | 个人信息 |
| 通知 | `api.getNotifications()` | 通知列表 |
| 个人中心 | `api.getProfile()` | 个人信息 |
| + 加入课程 | `api.joinCourse({joinCode})` | 加入课程 |
| 归档管理 | `api.getArchivedCourses()` | 归档课程 |
| 课堂排序 | `api.sortCourses([])` | 批量排序 |
| ▼加课码 | — (clipboard复制) | 无需后端接口 |
| 置顶 | `api.togglePin(courseId, true)` | 置顶课程 |
| 更多操作 | `api.archiveCourse(courseId)` | 归档课程 |
| Rail按钮 | 同教师主页 | 同上 |

### 学生课程详情按钮

| 按钮 | 调用的API函数 | 说明 |
|------|---------------|------|
| 课程容量 | `api.getCourseDetail(courseId)` | 课程详情 |
| 课程设置 | `api.updateCourse(courseId, data)` | 更新课程 |
| 打包下载 | `api.downloadCoursePackage(courseId)` | 打包下载 |
| 教学日历 | `api.getCourseCalendar(courseId)` | 教学日历 |
| 编辑排序 | `api.sortCourses([])` | 批量排序 |
