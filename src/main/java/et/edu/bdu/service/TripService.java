package et.edu.bdu.service;

import et.edu.bdu.model.Trip;
import et.edu.bdu.util.ApiException;
import et.edu.bdu.util.DatabaseConnection;

import java.math.BigDecimal;
import java.sql.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class TripService {

    public List<Trip> getAllTrips() {
        List<Trip> trips = new ArrayList<>();

        String sql = "SELECT * FROM trips ORDER BY id";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                trips.add(mapTrip(rs));
            }

            return trips;

        } catch (SQLException e) {
            throw new ApiException(500, "Failed to retrieve trips.");
        }
    }

    public Trip getTripById(Long id) {
        String sql = "SELECT * FROM trips WHERE id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapTrip(rs);
                }
            }

            throw new ApiException(404, "Trip not found.");

        } catch (SQLException e) {
            throw new ApiException(500, "Failed to retrieve trip.");
        }
    }

    public Trip createTrip(Long routeId, Long busId,
                           LocalDateTime departureTime,
                           LocalDateTime arrivalTime,
                           BigDecimal fare) {

        validateTrip(routeId, busId, departureTime, arrivalTime, fare);

        String sql = "INSERT INTO trips "
                + "(route_id, bus_id, departure_time, arrival_time, fare, status) "
                + "VALUES (?, ?, ?, ?, ?, 'SCHEDULED') RETURNING *";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, routeId);
            ps.setLong(2, busId);
            ps.setTimestamp(3, Timestamp.valueOf(departureTime));
            ps.setTimestamp(4, Timestamp.valueOf(arrivalTime));
            ps.setBigDecimal(5, fare);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapTrip(rs);
                }
            }

            throw new ApiException(500, "Failed to create trip.");

        } catch (SQLException e) {
            if ("23503".equals(e.getSQLState())) {
                throw new ApiException(400, "Invalid bus ID or route ID.");
            }
            throw new ApiException(500, "Failed to create trip.");
        }
    }

    public Trip updateTrip(Long id, Long routeId, Long busId,
                           LocalDateTime departureTime,
                           LocalDateTime arrivalTime,
                           BigDecimal fare) {

        validateTrip(routeId, busId, departureTime, arrivalTime, fare);

        String sql = "UPDATE trips SET route_id = ?, bus_id = ?, "
                + "departure_time = ?, arrival_time = ?, fare = ? "
                + "WHERE id = ? RETURNING *";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, routeId);
            ps.setLong(2, busId);
            ps.setTimestamp(3, Timestamp.valueOf(departureTime));
            ps.setTimestamp(4, Timestamp.valueOf(arrivalTime));
            ps.setBigDecimal(5, fare);
            ps.setLong(6, id);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapTrip(rs);
                }
            }

            throw new ApiException(404, "Trip not found.");
            
           } catch (SQLException e) {
            if ("23503".equals(e.getSQLState())) {
                throw new ApiException(400, "Invalid bus ID or route ID.");
            }
            throw new ApiException(500, "Failed to update trip.");
        }
    }

    public void updateTripStatus(Long id, String status) {

        if (status == null ||
                !(status.equals("SCHEDULED")
                || status.equals("CANCELLED")
                || status.equals("COMPLETED"))) {
            throw new ApiException(400, "Invalid trip status.");
        }

        String sql = "UPDATE trips SET status = ? WHERE id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, status);
            ps.setLong(2, id);

            if (ps.executeUpdate() == 0) {
                throw new ApiException(404, "Trip not found.");
            }

        } catch (SQLException e) {
            throw new ApiException(500, "Failed to update trip status.");
        }
    }

    private void validateTrip(Long routeId, Long busId,
                              LocalDateTime departureTime,
                              LocalDateTime arrivalTime,
                              BigDecimal fare) {

        if (routeId == null || busId == null 
                || departureTime == null || arrivalTime == null || fare == null) {
            throw new ApiException(400, "All trip fields are required.");
        }

        if (routeId <= 0 || busId <= 0) {
            throw new ApiException(400, "Invalid bus ID or route ID.");
        }

        if (!arrivalTime.isAfter(departureTime)) {
            throw new ApiException(400,
                    "Arrival time must be after departure time.");
        }

        if (fare.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ApiException(400, "Fare must be greater than zero.");
        }
    }

    private Trip mapTrip(ResultSet rs) throws SQLException {
        return new Trip(
                rs.getLong("id"),
                rs.getLong("route_id"),
                rs.getLong("bus_id"),
                rs.getTimestamp("departure_time").toLocalDateTime(),
                rs.getTimestamp("arrival_time").toLocalDateTime(),
                rs.getBigDecimal("fare"),
                rs.getString("status")
        );
    }
}