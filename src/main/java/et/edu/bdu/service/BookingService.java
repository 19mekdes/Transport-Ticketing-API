 package et.edu.bdu.service;

import et.edu.bdu.model.Booking;
import et.edu.bdu.util.DatabaseConnection;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.UUID;
import java.util.List;
import java.util.ArrayList;

public class BookingService {

    // GET ALL BOOKINGS - FOR STAFF
    public List<Booking> getAllBookings() throws SQLException {
        List<Booking> bookings = new ArrayList<>();

        String sql = "SELECT * FROM bookings ORDER BY id";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                bookings.add(mapBooking(rs));
            }
        }

        return bookings;
    }

    // GET BOOKINGS BELONGING TO ONE PASSENGER
    public List<Booking> getBookingsByUser(long userId)
            throws SQLException {

        List<Booking> bookings = new ArrayList<>();

        String sql = "SELECT * FROM bookings "
                + "WHERE user_id = ? ORDER BY id";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, userId);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    bookings.add(mapBooking(rs));
                }
            }
        }

        return bookings;
    }

    // GET BOOKING BY ID
    public Booking getBookingById(long id) throws SQLException {
        String sql = "SELECT * FROM bookings WHERE id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapBooking(rs);
                }
            }
        }

        return null;
    }

    // GET BOOKING BY ID AND PASSENGER ID
    public Booking getBookingById(long id, long userId)
            throws SQLException {

        String sql = "SELECT * FROM bookings "
                + "WHERE id = ? AND user_id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);
            ps.setLong(2, userId);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapBooking(rs);
                }
            }
        }

        return null;
    }

    // GET BOOKED SEATS FOR A TRIP
    public List<Integer> getBookedSeats(long tripId)
            throws SQLException {

        List<Integer> seats = new ArrayList<>();

        String sql = "SELECT seat_number FROM bookings "
                + "WHERE trip_id = ? "
                + "AND status IN ('RESERVED', 'CHECKED_IN') "
                + "ORDER BY seat_number";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, tripId);

            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    seats.add(rs.getInt("seat_number"));
                }
            }
        }

        return seats;
    }

    // CREATE PASSENGER RESERVATION
    public Booking createReservation(
            Booking booking, long authenticatedUserId)
            throws SQLException {

        if (booking == null
               ||  booking.getTripId() == null
               ||  booking.getTripId() <= 0
               ||  booking.getSeatNumber() <= 0
               ||  booking.getPassengerName() == null
               ||  booking.getPassengerName().trim().isEmpty()
               ||  booking.getPassengerPhone() == null
               ||  booking.getPassengerPhone().trim().isEmpty()
               ||  authenticatedUserId <= 0) {
           throw new IllegalArgumentException(
                    "Enter all required booking details.");
        }

        String bookingRef = generateBookingRef();

        String sql = "INSERT INTO bookings "
                + "(booking_ref, trip_id, seat_number, user_id, "
                + "passenger_name, passenger_phone, booking_type, status) "
                + "VALUES (?, ?, ?, ?, ?, ?, 'RESERVATION', 'RESERVED') "
                + "RETURNING *";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, bookingRef);
            ps.setLong(2, booking.getTripId());
            ps.setInt(3, booking.getSeatNumber());
            ps.setLong(4, authenticatedUserId);
            ps.setString(5, booking.getPassengerName().trim());
            ps.setString(6, booking.getPassengerPhone().trim());

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapBooking(rs);
                }
            }
        }

        return null;
    }

    // CREATE WALK-IN BOOKING
    public Booking createWalkInBooking(
            Booking booking, long authenticatedAgentId)
            throws SQLException {

        if (booking == null
               ||  booking.getTripId() == null
               ||  booking.getTripId() <= 0
               ||  booking.getSeatNumber() <= 0
               ||  booking.getPassengerName() == null
               ||  booking.getPassengerName().trim().isEmpty()
               ||  booking.getPassengerPhone() == null
               ||  booking.getPassengerPhone().trim().isEmpty()
               ||  authenticatedAgentId <= 0) {

            throw new IllegalArgumentException(
                    "Enter passenger details, trip and seat.");
        }

        String bookingRef = generateBookingRef();

        String sql = "INSERT INTO bookings "
                + "(booking_ref, trip_id, seat_number, user_id, "
                + "passenger_name, passenger_phone, booking_type, "
                + "status, recorded_by) "
                + "VALUES (?, ?, ?, NULL, ?, ?, 'WALK_IN', 'RESERVED', ?) "
                + "RETURNING *";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, bookingRef);
            ps.setLong(2, booking.getTripId());
            ps.setInt(3, booking.getSeatNumber());
            ps.setString(4, booking.getPassengerName().trim());
            ps.setString(5, booking.getPassengerPhone().trim());
            ps.setLong(6, authenticatedAgentId);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapBooking(rs);
                }
            }
        }

        return null;
    }

    // GENERATE BOOKING REFERENCE
    private String generateBookingRef() {
        return UUID.randomUUID().toString()
                .substring(0, 8).toUpperCase();
    }

    // CANCEL PASSENGER'S OWN RESERVATION
    public boolean cancelBooking(long id, long userId)
            throws SQLException {

        String sql = "UPDATE bookings "
                + "SET status = 'CANCELLED' "
                + "WHERE id = ? AND user_id = ? "
                + "AND status = 'RESERVED'";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);
            ps.setLong(2, userId);

            return ps.executeUpdate() > 0;
        }
    }

    // CHECK IN PASSENGER
    public boolean checkInBooking(long id) throws SQLException {

        String sql = "UPDATE bookings "
                + "SET status = 'CHECKED_IN', "
                + "checked_in_at = CURRENT_TIMESTAMP "
                + "WHERE id = ? AND status = 'RESERVED'";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);
 return ps.executeUpdate() > 0;
        }
    }

    // EXPIRE UNPAID ONLINE RESERVATIONS AFTER 15 MINUTES
    public int expireUnpaidReservations() throws SQLException {

        String sql = "UPDATE bookings b "
                + "SET status = 'EXPIRED' "
                + "WHERE b.booking_type = 'RESERVATION' "
                + "AND b.status = 'RESERVED' "
                + "AND b.created_at <= CURRENT_TIMESTAMP - INTERVAL '15 minutes' "
                + "AND NOT EXISTS ("
                + "    SELECT 1 FROM payments p "
                + "    WHERE p.booking_id = b.id"
                + ")";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            return ps.executeUpdate();
        }
    }

    // CONVERT DATABASE RESULT INTO BOOKING OBJECT
    private Booking mapBooking(ResultSet rs) throws SQLException {

        Booking booking = new Booking();

        booking.setId(rs.getLong("id"));
        booking.setBookingRef(rs.getString("booking_ref"));
        booking.setTripId(rs.getLong("trip_id"));
        booking.setSeatNumber(rs.getInt("seat_number"));

        long userId = rs.getLong("user_id");
        if (!rs.wasNull()) {
            booking.setUserId(userId);
        }

        booking.setPassengerName(rs.getString("passenger_name"));
        booking.setPassengerPhone(rs.getString("passenger_phone"));
        booking.setBookingType(rs.getString("booking_type"));
        booking.setStatus(rs.getString("status"));

        long recordedBy = rs.getLong("recorded_by");
        if (!rs.wasNull()) {
            booking.setRecordedBy(recordedBy);
        }

        java.sql.Timestamp created = rs.getTimestamp("created_at");
        if (created != null) {
            booking.setCreatedAt(created.toLocalDateTime());
        }

        java.sql.Timestamp checkedIn = rs.getTimestamp("checked_in_at");
        if (checkedIn != null) {
            booking.setCheckedInAt(checkedIn.toLocalDateTime());
        }

        return booking;
    }
}