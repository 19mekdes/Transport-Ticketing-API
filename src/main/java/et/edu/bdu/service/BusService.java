package et.edu.bdu.service;

import et.edu.bdu.model.Bus;
import et.edu.bdu.util.ApiException;
import et.edu.bdu.util.DatabaseConnection;

import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class BusService {

    public List<Bus> getAllBuses() {
        List<Bus> buses = new ArrayList<>();

        String sql = "SELECT * FROM buses ORDER BY id";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {

            while (rs.next()) {
                buses.add(mapBus(rs));
            }

            return buses;

        } catch (SQLException e) {
            throw new RuntimeException("Could not retrieve buses.", e);
        }
    }

    public Bus getBusById(Long id) {
        String sql = "SELECT * FROM buses WHERE id = ?";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setLong(1, id);

            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return mapBus(rs);
                }
            }

            throw new ApiException(404, "Bus not found.");

        } catch (SQLException e) {
            throw new RuntimeException("Could not retrieve bus.", e);
        }
    }

    public Bus createBus(String plateNumber, String model, int seatCapacity) {
        validateBus(plateNumber, model, seatCapacity);

        String sql = "INSERT INTO buses "
                + "(plate_number, model, seat_capacity, active) "
                + "VALUES (?, ?, ?, true) RETURNING *";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, plateNumber.trim());
            stmt.setString(2, model == null ? null : model.trim());
            stmt.setInt(3, seatCapacity);

            try (ResultSet rs = stmt.executeQuery()) {
                rs.next();
                return mapBus(rs);
            }

        } catch (SQLException e) {
            throw new RuntimeException("Could not create bus.", e);
        }
    }

    public Bus updateBus(Long id, String plateNumber,
                         String model, int seatCapacity) {
        validateBus(plateNumber, model, seatCapacity);

        String sql = "UPDATE buses SET plate_number = ?, "
                + "model = ?, seat_capacity = ? "
                + "WHERE id = ? RETURNING *";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setString(1, plateNumber.trim());
            stmt.setString(2, model == null ? null : model.trim());
            stmt.setInt(3, seatCapacity);
            stmt.setLong(4, id);

            try (ResultSet rs = stmt.executeQuery()) {
                if (rs.next()) {
                    return mapBus(rs);
                }
            }

            throw new ApiException(404, "Bus not found.");

        } catch (SQLException e) {
            throw new RuntimeException("Could not update bus.", e);
        }
    }

    public void deactivateBus(Long id) {
        changeActiveStatus(id, false);
    }

    public void activateBus(Long id) {
        changeActiveStatus(id, true);
    }

    private void changeActiveStatus(Long id, boolean active) {
        String sql = "UPDATE buses SET active = ? WHERE id = ?";

        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {

            stmt.setBoolean(1, active);
            stmt.setLong(2, id);

            if (stmt.executeUpdate() == 0) {
                throw new ApiException(404, "Bus not found.");
            }

        } catch (SQLException e) {
            throw new RuntimeException("Could not change bus status.", e);
        }
    }
    
private void validateBus(String plateNumber, String model,
                             int seatCapacity) {

        if (plateNumber == null || plateNumber.trim().isEmpty()) {
            throw new ApiException(400, "Plate number is required.");
        }

        if (plateNumber.trim().length() > 30) {
            throw new ApiException(400, "Plate number cannot exceed 30 characters.");
        }

        if (model != null && model.trim().length() > 100) {
            throw new ApiException(400, "Model cannot exceed 100 characters.");
        }

        if (seatCapacity <= 0) {
            throw new ApiException(400, "Seat capacity must be greater than zero.");
        }
    }

    private Bus mapBus(ResultSet rs) throws SQLException {
        return new Bus(
                rs.getLong("id"),
                rs.getString("plate_number"),
                rs.getString("model"),
                rs.getInt("seat_capacity"),
                rs.getBoolean("active")
        );
    }
}