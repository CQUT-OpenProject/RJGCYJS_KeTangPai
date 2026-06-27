package com.xinke.config;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import javax.sql.DataSource;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class DatabaseLifecycleManager implements ApplicationRunner {

    private static final String COURSE_MEMBERS_TABLE = "course_members";
    private static final String MEMBER_ARCHIVED_COLUMN = "archived";
    private static final String COURSE_ACTIVITIES_TABLE = "course_activities";
    private static final String GRADES_TABLE = "grades";
    private static final String HOMEWORK_SUBMISSIONS_TABLE = "homework_submissions";
    private static final String HOMEWORK_ATTACHMENTS_TABLE = "homework_attachments";
    private static final String HOMEWORK_CONTENT_ATTACHMENTS_TABLE = "homework_content_attachments";
    private static final String TOPIC_COMMENTS_TABLE = "topic_comments";

    private final DataSource dataSource;
    private final DatabaseProperties databaseProperties;

    public DatabaseLifecycleManager(DataSource dataSource, DatabaseProperties databaseProperties) {
        this.dataSource = dataSource;
        this.databaseProperties = databaseProperties;
    }

    @Override
    public void run(ApplicationArguments args) throws SQLException {
        if (databaseProperties.isLifecycleCheckEnabled()) {
            verifyConnection();
            ensureCourseMemberArchivedColumn();
            ensureCourseActivityHomeworkColumns();
            ensureHomeworkTables();
            ensureTopicCommentTable();
            ensureGradeSourceColumn();
        }
    }

    public Connection openConnection() throws SQLException {
        return dataSource.getConnection();
    }

    public void closeConnection(Connection connection) throws SQLException {
        if (connection != null && !connection.isClosed()) {
            connection.close();
        }
    }

    public boolean verifyConnection() throws SQLException {
        try (Connection connection = openConnection()) {
            return connection.isValid(3);
        }
    }

    private void ensureCourseMemberArchivedColumn() throws SQLException {
        try (Connection connection = openConnection()) {
            if (!tableExists(connection, COURSE_MEMBERS_TABLE) || columnExists(connection, COURSE_MEMBERS_TABLE, MEMBER_ARCHIVED_COLUMN)) {
                return;
            }
            try (Statement statement = connection.createStatement()) {
                statement.executeUpdate("ALTER TABLE course_members ADD COLUMN archived TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否归档：0否，1是' AFTER pinned");
            }
            try (Statement statement = connection.createStatement()) {
                statement.executeUpdate("CREATE INDEX idx_course_members_archived ON course_members (user_id, archived, display_order)");
            }
        }
    }

    private void ensureCourseActivityHomeworkColumns() throws SQLException {
        try (Connection connection = openConnection()) {
            if (!tableExists(connection, COURSE_ACTIVITIES_TABLE)) {
                return;
            }
            addColumnIfMissing(connection, COURSE_ACTIVITIES_TABLE, "deadline",
                    "ALTER TABLE course_activities ADD COLUMN deadline DATETIME NULL COMMENT '作业截止时间' AFTER content");
            addColumnIfMissing(connection, COURSE_ACTIVITIES_TABLE, "assignment_type",
                    "ALTER TABLE course_activities ADD COLUMN assignment_type VARCHAR(40) NULL COMMENT '作业类型：个人作业、小组作业等' AFTER deadline");
            addColumnIfMissing(connection, COURSE_ACTIVITIES_TABLE, "total_score",
                    "ALTER TABLE course_activities ADD COLUMN total_score DECIMAL(6,2) NULL COMMENT '作业满分' AFTER assignment_type");
            addColumnIfMissing(connection, COURSE_ACTIVITIES_TABLE, "status",
                    "ALTER TABLE course_activities ADD COLUMN status VARCHAR(20) NULL COMMENT '活动状态' AFTER total_score");
            addIndexIfMissing(connection, COURSE_ACTIVITIES_TABLE, "idx_course_activities_type_status",
                    "CREATE INDEX idx_course_activities_type_status ON course_activities (course_id, type, status)");
        }
    }

    private void ensureHomeworkTables() throws SQLException {
        try (Connection connection = openConnection()) {
            if (!tableExists(connection, HOMEWORK_SUBMISSIONS_TABLE)) {
                try (Statement statement = connection.createStatement()) {
                    statement.executeUpdate("""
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
                              KEY idx_homework_submissions_status (homework_id, status)
                            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学生作业提交表'
                            """);
                }
            }
            if (!tableExists(connection, HOMEWORK_ATTACHMENTS_TABLE)) {
                try (Statement statement = connection.createStatement()) {
                    statement.executeUpdate("""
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
                              KEY idx_homework_attachments_homework (homework_id)
                            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='学生作业附件表'
                            """);
                }
            }
            if (!tableExists(connection, HOMEWORK_CONTENT_ATTACHMENTS_TABLE)) {
                try (Statement statement = connection.createStatement()) {
                    statement.executeUpdate("""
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
                              KEY idx_homework_content_attachments_homework (homework_id, created_at)
                            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='教师作业内容附件表'
                            """);
                }
            }
        }
    }

    private void ensureGradeSourceColumn() throws SQLException {
        try (Connection connection = openConnection()) {
            if (!tableExists(connection, GRADES_TABLE)) {
                return;
            }
            addColumnIfMissing(connection, GRADES_TABLE, "source_id",
                    "ALTER TABLE grades ADD COLUMN source_id VARCHAR(36) NULL COMMENT '成绩来源ID，如作业活动ID' AFTER type");
            addIndexIfMissing(connection, GRADES_TABLE, "idx_grades_source",
                    "CREATE INDEX idx_grades_source ON grades (course_id, type, source_id)");
        }
    }

    private void ensureTopicCommentTable() throws SQLException {
        try (Connection connection = openConnection()) {
            if (tableExists(connection, TOPIC_COMMENTS_TABLE)) {
                return;
            }
            try (Statement statement = connection.createStatement()) {
                statement.executeUpdate("""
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
                          KEY idx_topic_comments_course (course_id, topic_id)
                        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='话题评论表'
                        """);
            }
        }
    }

    private void addColumnIfMissing(Connection connection, String tableName, String columnName, String ddl) throws SQLException {
        if (columnExists(connection, tableName, columnName)) {
            return;
        }
        try (Statement statement = connection.createStatement()) {
            statement.executeUpdate(ddl);
        }
    }

    private void addIndexIfMissing(Connection connection, String tableName, String indexName, String ddl) throws SQLException {
        if (indexExists(connection, tableName, indexName)) {
            return;
        }
        try (Statement statement = connection.createStatement()) {
            statement.executeUpdate(ddl);
        }
    }

    private boolean tableExists(Connection connection, String tableName) throws SQLException {
        DatabaseMetaData metaData = connection.getMetaData();
        try (ResultSet tables = metaData.getTables(connection.getCatalog(), null, tableName, null)) {
            if (tables.next()) {
                return true;
            }
        }
        try (ResultSet tables = metaData.getTables(connection.getCatalog(), null, tableName.toUpperCase(), null)) {
            return tables.next();
        }
    }

    private boolean columnExists(Connection connection, String tableName, String columnName) throws SQLException {
        DatabaseMetaData metaData = connection.getMetaData();
        try (ResultSet columns = metaData.getColumns(connection.getCatalog(), null, tableName, columnName)) {
            if (columns.next()) {
                return true;
            }
        }
        try (ResultSet columns = metaData.getColumns(connection.getCatalog(), null, tableName.toUpperCase(), columnName.toUpperCase())) {
            return columns.next();
        }
    }

    private boolean indexExists(Connection connection, String tableName, String indexName) throws SQLException {
        DatabaseMetaData metaData = connection.getMetaData();
        try (ResultSet indexes = metaData.getIndexInfo(connection.getCatalog(), null, tableName, false, false)) {
            while (indexes.next()) {
                String current = indexes.getString("INDEX_NAME");
                if (current != null && current.equalsIgnoreCase(indexName)) {
                    return true;
                }
            }
        }
        try (ResultSet indexes = metaData.getIndexInfo(connection.getCatalog(), null, tableName.toUpperCase(), false, false)) {
            while (indexes.next()) {
                String current = indexes.getString("INDEX_NAME");
                if (current != null && current.equalsIgnoreCase(indexName)) {
                    return true;
                }
            }
        }
        return false;
    }
}

