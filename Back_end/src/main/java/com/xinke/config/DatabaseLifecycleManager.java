package com.xinke.config;

import java.sql.Connection;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

@Component
public class DatabaseLifecycleManager implements ApplicationRunner {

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
}

