CREATE TABLE users (
  id VARCHAR(36) NOT NULL COMMENT '用户唯一ID',
  account VARCHAR(80) NOT NULL COMMENT '登录账号，可为邮箱、手机号或自定义账号',
  password_hash VARCHAR(255) NOT NULL COMMENT '密码哈希',
  name VARCHAR(50) NOT NULL COMMENT '用户姓名',
  role VARCHAR(20) NOT NULL COMMENT '用户角色：teacher、student',
  avatar VARCHAR(255) NULL COMMENT '头像地址',
  school VARCHAR(120) NULL COMMENT '学校或机构名称',
  phone VARCHAR(20) NULL COMMENT '手机号',
  email VARCHAR(120) NULL COMMENT '邮箱',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '账号状态：active、disabled',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_users_account (account),
  UNIQUE KEY uk_users_phone (phone),
  UNIQUE KEY uk_users_email (email),
  KEY idx_users_role (role),
  KEY idx_users_deleted (deleted)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='用户表';

CREATE TABLE sms_codes (
  id VARCHAR(36) NOT NULL COMMENT '验证码记录ID',
  phone VARCHAR(20) NOT NULL COMMENT '手机号',
  code VARCHAR(10) NOT NULL COMMENT '验证码',
  type VARCHAR(20) NOT NULL COMMENT '用途：login、register、reset',
  used TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已使用：0否，1是',
  expire_at DATETIME NOT NULL COMMENT '过期时间',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (id),
  KEY idx_sms_codes_phone_type (phone, type, used),
  KEY idx_sms_codes_expire_at (expire_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='短信验证码表';

CREATE TABLE courses (
  id VARCHAR(36) NOT NULL COMMENT '课程唯一ID',
  name VARCHAR(120) NOT NULL COMMENT '课程名称',
  class_info VARCHAR(160) NULL COMMENT '班级信息',
  join_code CHAR(6) NOT NULL COMMENT '加课码',
  instructor_id VARCHAR(36) NOT NULL COMMENT '授课教师用户ID',
  instructor_name VARCHAR(50) NOT NULL COMMENT '授课教师姓名冗余',
  semester VARCHAR(80) NOT NULL COMMENT '学期',
  type VARCHAR(20) NOT NULL DEFAULT 'mixed' COMMENT '课程类型：mixed、student、teacher',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '课程状态：active、closed、archived',
  description TEXT NULL COMMENT '课程描述',
  schedule VARCHAR(255) NULL COMMENT '上课时间安排',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_courses_join_code (join_code),
  KEY idx_courses_instructor (instructor_id),
  KEY idx_courses_status (status),
  CONSTRAINT fk_courses_instructor FOREIGN KEY (instructor_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课程表';

CREATE TABLE course_members (
  id VARCHAR(36) NOT NULL COMMENT '课程成员记录ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
  role VARCHAR(20) NOT NULL DEFAULT 'student' COMMENT '成员角色：teacher、assistant、student',
  pinned TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否置顶：0否，1是',
  archived TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否归档：0否，1是',
  display_order INT NOT NULL DEFAULT 0 COMMENT '展示排序值',
  joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '加入时间',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_course_members_course_user (course_id, user_id),
  KEY idx_course_members_user (user_id),
  KEY idx_course_members_pinned (course_id, pinned, display_order),
  KEY idx_course_members_archived (user_id, archived, display_order),
  CONSTRAINT fk_course_members_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_course_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课程成员表';

CREATE TABLE course_chapters (
  id VARCHAR(36) NOT NULL COMMENT '章节ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  title VARCHAR(120) NOT NULL COMMENT '章节标题',
  display_order INT NOT NULL DEFAULT 0 COMMENT '展示排序值',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_course_chapters_course (course_id, display_order),
  CONSTRAINT fk_course_chapters_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课程章节表';

CREATE TABLE course_activities (
  id VARCHAR(36) NOT NULL COMMENT '课程活动ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  chapter_id VARCHAR(36) NULL COMMENT '章节ID',
  title VARCHAR(120) NOT NULL COMMENT '活动标题',
  type VARCHAR(30) NOT NULL COMMENT '活动类型：courseware、homework、material、interaction、topic',
  content TEXT NULL COMMENT '活动内容',
  deadline DATETIME NULL COMMENT '作业截止时间',
  assignment_type VARCHAR(40) NULL COMMENT '作业类型：个人作业、小组作业等',
  total_score DECIMAL(6,2) NULL COMMENT '作业满分',
  status VARCHAR(20) NULL COMMENT '活动状态',
  display_order INT NOT NULL DEFAULT 0 COMMENT '展示排序值',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_course_activities_course (course_id, display_order),
  KEY idx_course_activities_chapter (chapter_id),
  KEY idx_course_activities_type_status (course_id, type, status),
  CONSTRAINT fk_course_activities_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_course_activities_chapter FOREIGN KEY (chapter_id) REFERENCES course_chapters(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课程活动表';

CREATE TABLE homework_submissions (
  id VARCHAR(36) NOT NULL COMMENT '作业提交ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  homework_id VARCHAR(36) NOT NULL COMMENT '作业活动ID',
  student_id VARCHAR(36) NOT NULL COMMENT '学生用户ID',
  student_name VARCHAR(50) NOT NULL COMMENT '学生姓名冗余',
  message TEXT NULL COMMENT '学生作业留言',
  status VARCHAR(20) NOT NULL DEFAULT 'draft' COMMENT '提交状态：draft、submitted、reviewed、returned',
  score DECIMAL(6,2) NULL COMMENT '教师评分',
  total_score DECIMAL(6,2) NOT NULL DEFAULT 100.00 COMMENT '作业满分',
  feedback TEXT NULL COMMENT '教师评语',
  word_count INT NOT NULL DEFAULT 0 COMMENT '作业留言字数',
  review_count INT NOT NULL DEFAULT 0 COMMENT '批阅次数',
  submitted_at DATETIME NULL COMMENT '学生确认提交时间',
  reviewed_at DATETIME NULL COMMENT '教师批阅时间',
  reviewed_by VARCHAR(36) NULL COMMENT '批阅教师ID',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_homework_submission_student (homework_id, student_id),
  KEY idx_homework_submissions_course_homework (course_id, homework_id),
  KEY idx_homework_submissions_status (homework_id, status),
  CONSTRAINT fk_homework_submissions_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_homework_submissions_homework FOREIGN KEY (homework_id) REFERENCES course_activities(id) ON DELETE CASCADE,
  CONSTRAINT fk_homework_submissions_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_homework_submissions_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学生作业提交表';

CREATE TABLE homework_attachments (
  id VARCHAR(36) NOT NULL COMMENT '作业附件ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  homework_id VARCHAR(36) NOT NULL COMMENT '作业活动ID',
  submission_id VARCHAR(36) NOT NULL COMMENT '作业提交ID',
  original_name VARCHAR(255) NOT NULL COMMENT '原始文件名',
  storage_path VARCHAR(500) NOT NULL COMMENT '服务器存储路径',
  content_type VARCHAR(120) NULL COMMENT '文件MIME类型',
  size_bytes BIGINT NOT NULL DEFAULT 0 COMMENT '文件大小',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  PRIMARY KEY (id),
  KEY idx_homework_attachments_submission (submission_id, created_at),
  KEY idx_homework_attachments_homework (homework_id),
  CONSTRAINT fk_homework_attachments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_homework_attachments_homework FOREIGN KEY (homework_id) REFERENCES course_activities(id) ON DELETE CASCADE,
  CONSTRAINT fk_homework_attachments_submission FOREIGN KEY (submission_id) REFERENCES homework_submissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学生作业附件表';

CREATE TABLE homework_content_attachments (
  id VARCHAR(36) NOT NULL COMMENT '作业内容附件ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  homework_id VARCHAR(36) NOT NULL COMMENT '作业活动ID',
  original_name VARCHAR(255) NOT NULL COMMENT '原始文件名',
  storage_path VARCHAR(500) NOT NULL COMMENT '服务器存储路径',
  content_type VARCHAR(120) NULL COMMENT '文件MIME类型',
  size_bytes BIGINT NOT NULL DEFAULT 0 COMMENT '文件大小',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间',
  PRIMARY KEY (id),
  KEY idx_homework_content_attachments_homework (homework_id, created_at),
  CONSTRAINT fk_homework_content_attachments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_homework_content_attachments_homework FOREIGN KEY (homework_id) REFERENCES course_activities(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='教师作业内容附件表';

CREATE TABLE topic_comments (
  id VARCHAR(36) NOT NULL COMMENT '话题评论ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  topic_id VARCHAR(36) NOT NULL COMMENT '话题活动ID',
  user_id VARCHAR(36) NOT NULL COMMENT '评论用户ID',
  user_name VARCHAR(50) NOT NULL COMMENT '评论用户姓名冗余',
  content TEXT NOT NULL COMMENT '评论内容',
  real_name TINYINT(1) NOT NULL DEFAULT 1 COMMENT '是否实名发表：0匿名，1实名',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_topic_comments_topic (topic_id, created_at),
  KEY idx_topic_comments_course (course_id, topic_id),
  CONSTRAINT fk_topic_comments_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_topic_comments_topic FOREIGN KEY (topic_id) REFERENCES course_activities(id) ON DELETE CASCADE,
  CONSTRAINT fk_topic_comments_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='话题评论表';

CREATE TABLE course_calendar_events (
  id VARCHAR(36) NOT NULL COMMENT '日历事件ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  title VARCHAR(120) NOT NULL COMMENT '事件标题',
  event_date DATE NOT NULL COMMENT '事件日期',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_course_calendar_events_course_date (course_id, event_date),
  CONSTRAINT fk_calendar_events_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课程日历事件表';

CREATE TABLE course_packages (
  id VARCHAR(36) NOT NULL COMMENT '打包任务ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  download_url VARCHAR(500) NULL COMMENT '下载地址',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '任务状态：pending、ready、failed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_course_packages_course (course_id, status),
  CONSTRAINT fk_course_packages_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课程资料打包记录表';

CREATE TABLE classroom_sessions (
  id VARCHAR(36) NOT NULL COMMENT '课堂会话ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  started_by VARCHAR(36) NOT NULL COMMENT '发起教师用户ID',
  start_time DATETIME NOT NULL COMMENT '开始时间',
  end_time DATETIME NULL COMMENT '结束时间',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '会话状态：active、ended',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_classroom_sessions_course (course_id, status),
  CONSTRAINT fk_classroom_sessions_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_classroom_sessions_started_by FOREIGN KEY (started_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课堂会话表';

CREATE TABLE attendance_records (
  id VARCHAR(36) NOT NULL COMMENT '考勤记录ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  session_id VARCHAR(36) NULL COMMENT '课堂会话ID',
  student_id VARCHAR(36) NULL COMMENT '学生用户ID',
  student_name VARCHAR(50) NULL COMMENT '学生姓名冗余',
  attendance_date DATE NOT NULL COMMENT '考勤日期',
  status VARCHAR(20) NOT NULL DEFAULT 'absent' COMMENT '考勤状态：present、absent、late、excused',
  method VARCHAR(20) NOT NULL COMMENT '考勤方式：qrcode、code、gps',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_attendance_course_date (course_id, attendance_date),
  KEY idx_attendance_student (student_id),
  CONSTRAINT fk_attendance_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_attendance_session FOREIGN KEY (session_id) REFERENCES classroom_sessions(id) ON DELETE SET NULL,
  CONSTRAINT fk_attendance_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='考勤记录表';

CREATE TABLE classroom_questions (
  id VARCHAR(36) NOT NULL COMMENT '课堂提问ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  session_id VARCHAR(36) NULL COMMENT '课堂会话ID',
  content TEXT NOT NULL COMMENT '提问内容',
  created_by VARCHAR(36) NOT NULL COMMENT '发起用户ID',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_classroom_questions_course (course_id, created_at),
  CONSTRAINT fk_classroom_questions_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_classroom_questions_session FOREIGN KEY (session_id) REFERENCES classroom_sessions(id) ON DELETE SET NULL,
  CONSTRAINT fk_classroom_questions_user FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课堂提问表';

CREATE TABLE classroom_rush_answers (
  id VARCHAR(36) NOT NULL COMMENT '抢答活动ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  session_id VARCHAR(36) NULL COMMENT '课堂会话ID',
  question VARCHAR(500) NOT NULL COMMENT '抢答题目',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '抢答状态：active、closed',
  created_by VARCHAR(36) NOT NULL COMMENT '发起用户ID',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_classroom_rush_course (course_id, status),
  CONSTRAINT fk_classroom_rush_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_classroom_rush_session FOREIGN KEY (session_id) REFERENCES classroom_sessions(id) ON DELETE SET NULL,
  CONSTRAINT fk_classroom_rush_user FOREIGN KEY (created_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课堂抢答表';

CREATE TABLE classroom_blackboards (
  id VARCHAR(36) NOT NULL COMMENT '黑板记录ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  session_id VARCHAR(36) NULL COMMENT '课堂会话ID',
  content TEXT NOT NULL COMMENT '黑板内容',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_classroom_blackboards_course (course_id, updated_at),
  CONSTRAINT fk_classroom_blackboards_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_classroom_blackboards_session FOREIGN KEY (session_id) REFERENCES classroom_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课堂黑板表';

CREATE TABLE classroom_live_sessions (
  id VARCHAR(36) NOT NULL COMMENT '直播记录ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  session_id VARCHAR(36) NULL COMMENT '课堂会话ID',
  live_url VARCHAR(500) NOT NULL COMMENT '直播地址',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '直播状态：active、ended',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_classroom_live_course (course_id, status),
  CONSTRAINT fk_classroom_live_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_classroom_live_session FOREIGN KEY (session_id) REFERENCES classroom_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课堂直播表';

CREATE TABLE classroom_records (
  id VARCHAR(36) NOT NULL COMMENT '录屏记录ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  session_id VARCHAR(36) NULL COMMENT '课堂会话ID',
  record_url VARCHAR(500) NULL COMMENT '录屏回放地址',
  status VARCHAR(20) NOT NULL DEFAULT 'recording' COMMENT '录屏状态：recording、ready、failed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_classroom_records_course (course_id, status),
  CONSTRAINT fk_classroom_records_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_classroom_records_session FOREIGN KEY (session_id) REFERENCES classroom_sessions(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='课堂录屏表';

CREATE TABLE grades (
  id VARCHAR(36) NOT NULL COMMENT '成绩记录ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  student_id VARCHAR(36) NOT NULL COMMENT '学生用户ID',
  student_name VARCHAR(50) NOT NULL COMMENT '学生姓名冗余',
  type VARCHAR(20) NOT NULL COMMENT '成绩类型：homework、exam、interaction、final',
  source_id VARCHAR(36) NULL COMMENT '成绩来源ID，如作业活动ID',
  score DECIMAL(6,2) NOT NULL COMMENT '得分',
  total DECIMAL(6,2) NOT NULL DEFAULT 100.00 COMMENT '满分',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_grades_course (course_id),
  KEY idx_grades_student (student_id),
  KEY idx_grades_source (course_id, type, source_id),
  CONSTRAINT fk_grades_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_grades_student FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='成绩表';

CREATE TABLE analytics_snapshots (
  id VARCHAR(36) NOT NULL COMMENT '学情快照ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  total_students INT NOT NULL DEFAULT 0 COMMENT '学生总数',
  average_score DECIMAL(6,2) NOT NULL DEFAULT 0.00 COMMENT '平均分',
  participation_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT '参与率百分比',
  mastery_json JSON NULL COMMENT '知识点掌握情况JSON',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_analytics_snapshots_course (course_id, created_at),
  CONSTRAINT fk_analytics_snapshots_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学情分析快照表';

CREATE TABLE knowledge_graph_nodes (
  id VARCHAR(36) NOT NULL COMMENT '知识图谱节点ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  label VARCHAR(120) NOT NULL COMMENT '节点名称',
  mastery DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT '掌握度百分比',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_knowledge_nodes_course (course_id),
  CONSTRAINT fk_knowledge_nodes_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='知识图谱节点表';

CREATE TABLE knowledge_graph_edges (
  id VARCHAR(36) NOT NULL COMMENT '知识图谱关系ID',
  course_id VARCHAR(36) NOT NULL COMMENT '课程ID',
  source_node_id VARCHAR(36) NOT NULL COMMENT '起点节点ID',
  target_node_id VARCHAR(36) NOT NULL COMMENT '终点节点ID',
  relation VARCHAR(80) NOT NULL COMMENT '关系名称',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_knowledge_edges_course (course_id),
  CONSTRAINT fk_knowledge_edges_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
  CONSTRAINT fk_knowledge_edges_source FOREIGN KEY (source_node_id) REFERENCES knowledge_graph_nodes(id) ON DELETE CASCADE,
  CONSTRAINT fk_knowledge_edges_target FOREIGN KEY (target_node_id) REFERENCES knowledge_graph_nodes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='知识图谱关系表';

CREATE TABLE notifications (
  id VARCHAR(36) NOT NULL COMMENT '通知ID',
  user_id VARCHAR(36) NOT NULL COMMENT '接收用户ID',
  course_id VARCHAR(36) NULL COMMENT '关联课程ID',
  title VARCHAR(120) NOT NULL COMMENT '通知标题',
  content TEXT NOT NULL COMMENT '通知内容',
  type VARCHAR(30) NOT NULL DEFAULT 'system' COMMENT '通知类型：system、course、assignment、announcement',
  read_flag TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已读：0未读，1已读',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_notifications_user_read (user_id, read_flag, created_at),
  KEY idx_notifications_course (course_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='通知表';

CREATE TABLE todos (
  id VARCHAR(36) NOT NULL COMMENT '待办ID',
  user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
  title VARCHAR(160) NOT NULL COMMENT '待办标题',
  type VARCHAR(30) NOT NULL COMMENT '待办类型',
  deadline DATETIME NULL COMMENT '截止时间',
  status VARCHAR(20) NOT NULL DEFAULT 'pending' COMMENT '状态：pending、completed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_todos_user_status (user_id, status, deadline),
  CONSTRAINT fk_todos_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='待办事项表';

CREATE TABLE messages (
  id VARCHAR(36) NOT NULL COMMENT '私信ID',
  sender_id VARCHAR(36) NOT NULL COMMENT '发送用户ID',
  receiver_id VARCHAR(36) NOT NULL COMMENT '接收用户ID',
  content TEXT NOT NULL COMMENT '消息内容',
  read_flag TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否已读：0未读，1已读',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  PRIMARY KEY (id),
  KEY idx_messages_receiver_read (receiver_id, read_flag, created_at),
  KEY idx_messages_sender (sender_id, created_at),
  CONSTRAINT fk_messages_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_messages_receiver FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='私信表';

CREATE TABLE friendships (
  id VARCHAR(36) NOT NULL COMMENT '好友关系ID',
  user_id VARCHAR(36) NOT NULL COMMENT '用户ID',
  friend_id VARCHAR(36) NOT NULL COMMENT '好友用户ID',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '关系状态：active、blocked',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_friendships_pair (user_id, friend_id),
  KEY idx_friendships_friend (friend_id),
  CONSTRAINT fk_friendships_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_friendships_friend FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='好友关系表';

CREATE TABLE feedback (
  id VARCHAR(36) NOT NULL COMMENT '反馈ID',
  user_id VARCHAR(36) NOT NULL COMMENT '提交用户ID',
  content TEXT NOT NULL COMMENT '反馈内容',
  status VARCHAR(20) NOT NULL DEFAULT 'open' COMMENT '处理状态：open、processed',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '提交时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_feedback_user (user_id, created_at),
  CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='反馈表';

CREATE TABLE news (
  id VARCHAR(36) NOT NULL COMMENT '新闻ID',
  title VARCHAR(200) NOT NULL COMMENT '新闻标题',
  content TEXT NOT NULL COMMENT '新闻正文',
  image_url VARCHAR(500) NULL COMMENT '封面图片地址',
  publish_date DATE NOT NULL COMMENT '发布日期',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_news_publish_date (publish_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='新闻公告表';

CREATE TABLE products (
  id VARCHAR(36) NOT NULL COMMENT '产品ID',
  name VARCHAR(120) NOT NULL COMMENT '产品名称',
  description_json JSON NOT NULL COMMENT '产品描述数组JSON',
  tags_json JSON NOT NULL COMMENT '标签数组JSON',
  display_order INT NOT NULL DEFAULT 0 COMMENT '展示排序值',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_products_display_order (display_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='产品信息表';

CREATE TABLE ai_conversations (
  id VARCHAR(36) NOT NULL COMMENT 'AI会话ID',
  user_id VARCHAR(36) NULL COMMENT '用户ID，未登录时为空',
  page_type VARCHAR(80) NOT NULL COMMENT '页面类型',
  title VARCHAR(160) NULL COMMENT '会话标题',
  context_json JSON NULL COMMENT '页面上下文JSON',
  status VARCHAR(20) NOT NULL DEFAULT 'active' COMMENT '会话状态：active、closed',
  deleted TINYINT(1) NOT NULL DEFAULT 0 COMMENT '逻辑删除标记：0未删除，1已删除',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (id),
  KEY idx_ai_conversations_user (user_id, updated_at),
  KEY idx_ai_conversations_page_type (page_type),
  CONSTRAINT fk_ai_conversations_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AI会话表';

CREATE TABLE ai_messages (
  id VARCHAR(36) NOT NULL COMMENT 'AI消息ID',
  conversation_id VARCHAR(36) NOT NULL COMMENT 'AI会话ID',
  role VARCHAR(20) NOT NULL COMMENT '消息角色：user、assistant',
  content TEXT NOT NULL COMMENT '消息内容',
  page_data_json JSON NULL COMMENT '发送时页面上下文JSON',
  suggestions_json JSON NULL COMMENT '建议问题数组JSON',
  token_count INT NOT NULL DEFAULT 0 COMMENT '模型消耗token数',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (id),
  KEY idx_ai_messages_conversation (conversation_id, created_at),
  CONSTRAINT fk_ai_messages_conversation FOREIGN KEY (conversation_id) REFERENCES ai_conversations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='AI消息表';

