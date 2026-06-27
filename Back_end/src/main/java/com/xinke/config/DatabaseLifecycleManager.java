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
}

