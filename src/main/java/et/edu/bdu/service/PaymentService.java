 package et.edu.bdu.service;

import et.edu.bdu.model.Payment;
import et.edu.bdu.util.DatabaseConnection;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class PaymentService {

    // GET ALL PAYMENTS
    public List<Payment> getAllPayments() throws SQLException {

        List<Payment> payments = new ArrayList<>();

        String sql = "SELECT * FROM payments ORDER BY id";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                payments.add(mapPayment(rs));
            }
        }

        return payments;
    }

    // GET PAYMENT BY ID
    public Payment getPaymentById(long id) throws SQLException {

        String sql = "SELECT * FROM payments WHERE id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapPayment(rs);
                }
            }
        }

        return null;
    }

    // CREATE PAYMENT USING AUTHENTICATED STAFF ID
    public Payment createPayment(
            Payment payment, long authenticatedStaffId)
            throws SQLException {

        if (payment == null
               ||  payment.getBookingId() == null
               ||  payment.getBookingId() <= 0
               ||  payment.getAmount() == null
               ||  payment.getAmount().compareTo(BigDecimal.ZERO) <= 0
                || authenticatedStaffId <= 0) {

            throw new IllegalArgumentException(
                    "Enter a valid booking ID and amount.");
        }

        String checkSql =
                "SELECT b.status, t.fare "
                + "FROM bookings b "
                + "JOIN trips t ON b.trip_id = t.id "
                + "WHERE b.id = ? "
                + "FOR UPDATE OF b";

        String insertSql =
                "INSERT INTO payments "
                + "(booking_id, amount, status, paid_at, recorded_by) "
                + "VALUES (?, ?, 'PAID', ?, ?) "
                + "RETURNING *";

        try (Connection con = DatabaseConnection.getConnection()) {

            con.setAutoCommit(false);

            try {
                // LOCK BOOKING AND CHECK STATUS
                try (PreparedStatement checkPs =
                        con.prepareStatement(checkSql)) {

                    checkPs.setLong(1, payment.getBookingId());

                    try (ResultSet rs = checkPs.executeQuery()) {

                        if (!rs.next()) {
                            throw new IllegalArgumentException(
                                    "Booking does not exist.");
                        }

                        String bookingStatus = rs.getString("status");
                        BigDecimal tripFare = rs.getBigDecimal("fare");

                        if (!"RESERVED".equals(bookingStatus)
                                && !"CHECKED_IN".equals(bookingStatus)) {

                            throw new IllegalArgumentException(
                                    "Payment is not allowed for this booking status.");
                        }

                        if (payment.getAmount().compareTo(tripFare) != 0) {
                            throw new IllegalArgumentException(
                                    "Payment amount must match the trip fare: "
                                    + tripFare);
                        }
                    }
                }

                // INSERT PAYMENT
                try (PreparedStatement ps =
                        con.prepareStatement(insertSql)) {
                  ps.setLong(1, payment.getBookingId());
                    ps.setBigDecimal(2, payment.getAmount());
                    ps.setTimestamp(3,
                            Timestamp.valueOf(LocalDateTime.now()));
                    ps.setLong(4, authenticatedStaffId);

                    try (ResultSet rs = ps.executeQuery()) {

                        if (rs.next()) {
                            Payment savedPayment = mapPayment(rs);
                            con.commit();
                            return savedPayment;
                        }
                    }
                }

                con.rollback();
                return null;

            } catch (SQLException | RuntimeException e) {

                con.rollback();
                throw e;

            } finally {
                con.setAutoCommit(true);
            }
        }
    }

    // REFUND PAYMENT
    public boolean refundPayment(long id) throws SQLException {

        String sql = "UPDATE payments "
                + "SET status = 'REFUNDED' "
                + "WHERE id = ? AND status = 'PAID'";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, id);

            return ps.executeUpdate() > 0;
        }
    }

    // MAP DATABASE RESULT TO PAYMENT OBJECT
    private Payment mapPayment(ResultSet rs) throws SQLException {

        Payment payment = new Payment();

        payment.setId(rs.getLong("id"));
        payment.setBookingId(rs.getLong("booking_id"));
        payment.setAmount(rs.getBigDecimal("amount"));
        payment.setStatus(rs.getString("status"));

        Timestamp paidAt = rs.getTimestamp("paid_at");

        if (paidAt != null) {
            payment.setPaidAt(paidAt.toLocalDateTime());
        }

        payment.setRecordedBy(rs.getLong("recorded_by"));

        return payment;
    }
}