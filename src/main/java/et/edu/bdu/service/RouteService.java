package et.edu.bdu.service;

import et.edu.bdu.model.Route;
import et.edu.bdu.util.ApiException;
import et.edu.bdu.util.DatabaseConnection;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class RouteService {

    public List<Route> getAllRoutes() {
        List<Route> routes = new ArrayList<>();

        String sql = "SELECT * FROM routes ORDER BY id";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                routes.add(mapRoute(rs));
            }

            return routes;

        } catch (SQLException e) {
            throw new RuntimeException("Could not retrieve routes.", e);
        }
    }

    public Route getRouteById(Long id) {
        String sql = "SELECT * FROM routes WHERE id = ?";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setLong(1, id);

            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return mapRoute(rs);
                }
            }

            throw new ApiException(404, "Route not found.");

        } catch (SQLException e) {
            throw new RuntimeException("Could not retrieve route.", e);
        }
    }

    public Route createRoute(String origin, String destination) {
        validateCities(origin, destination);

        String sql = "INSERT INTO routes "
                + "(origin_city, destination_city, active) "
                + "VALUES (?, ?, true) RETURNING *";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, origin.trim());
            stmt.setString(2, destination.trim());

            try (ResultSet rs = stmt.executeQuery()) {
                rs.next();
                return mapRoute(rs);
            }

        } catch (SQLException e) {
            throw new RuntimeException("Could not create route.", e);
        }
    }

    public Route updateRoute(Long id, String origin, String destination) {
        validateCities(origin, destination);

        String sql = "UPDATE routes SET origin_city = ?, "
                + "destination_city = ? WHERE id = ? RETURNING *";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, origin.trim());
            stmt.setString(2, destination.trim());
            stmt.setLong(3, id);

            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return mapRoute(rs);
                }
            }

            throw new ApiException(404, "Route not found.");

        } catch (SQLException e) {
            throw new RuntimeException("Could not update route.", e);
        }
    }

    public void deactivateRoute(Long id) {
        changeActiveStatus(id, false);
    }

    public void activateRoute(Long id) {
        changeActiveStatus(id, true);
    }

    private void changeActiveStatus(Long id, boolean active) {
        String sql = "UPDATE routes SET active = ? WHERE id = ?";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setBoolean(1, active);
            stmt.setLong(2, id);

            if (stmt.executeUpdate() == 0) {
                throw new ApiException(404, "Route not found.");
            }

        } catch (SQLException e) {
            throw new RuntimeException("Could not change route status.", e);
        }
    }
    
private void validateCities(String origin, String destination) {
        if (origin == null || origin.trim().isEmpty()
                 || destination == null || destination.trim().isEmpty()) {
            throw new ApiException(400, "Origin and destination are required.");
        }

        if (origin.trim().length() > 100
                || destination.trim().length() > 100) {
            throw new ApiException(400, "City names cannot exceed 100 characters.");
        }

        if (origin.trim().equalsIgnoreCase(destination.trim())) {
            throw new ApiException(400, "Origin and destination cannot be the same.");
        }
    }

    private Route mapRoute(ResultSet rs) throws SQLException {
        return new Route(
                rs.getLong("id"),
                rs.getString("origin_city"),
                rs.getString("destination_city"),
                rs.getBoolean("active")
        );
    }
}