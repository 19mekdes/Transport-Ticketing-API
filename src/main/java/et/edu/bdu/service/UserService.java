package et.edu.bdu.service;

import et.edu.bdu.model.User;
import et.edu.bdu.util.DatabaseConnection;

import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class UserService {

    private static final int ITERATIONS = 600000;
    private static final int KEY_LENGTH = 256;
    private static final int SALT_LENGTH = 16;

    // REGISTER A NEW PASSENGER
    public User register(String fullName, String email,
                         String phone, String password)
            throws SQLException, GeneralSecurityException {

        if (fullName == null || fullName.trim().isEmpty()
               ||  email == null || email.trim().isEmpty()
               ||  password == null || password.length() < 8) {

            throw new IllegalArgumentException(
                    "Enter your name, email and a password of at least 8 characters.");
        }

        return insertUser(fullName, email, phone, password, "PASSENGER");
    }

    // CREATE A NEW AGENT (ADMIN USE ONLY)
    public User createAgent(String fullName, String email,
                            String phone, String password)
            throws SQLException, GeneralSecurityException {

        if (fullName == null || fullName.trim().isEmpty()
               ||  email == null||  email.trim().isEmpty()
               ||  password == null || password.length() < 8) {

            throw new IllegalArgumentException(
                    "Enter name, email and a password of at least 8 characters.");
        }

        return insertUser(fullName, email, phone, password, "AGENT");
    }

    // SAVE USER WITH THE SPECIFIED ROLE
    private User insertUser(String fullName, String email,
                            String phone, String password, String role)
            throws SQLException, GeneralSecurityException {

        String hashedPassword = hashPassword(password);

        String sql = "INSERT INTO users "
                + "(full_name, email, phone, password_hash, role, active) "
                + "VALUES (?, ?, ?, ?, ?, TRUE) "
                + "RETURNING id, full_name, email, phone, role, active, created_at";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, fullName.trim());
            ps.setString(2, email.trim().toLowerCase());
            ps.setString(3, phone);
            ps.setString(4, hashedPassword);
            ps.setString(5, role);

            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapUser(rs);
                }
            }

        } catch (SQLException e) {
            if ("23505".equals(e.getSQLState())) {
                throw new SQLException("This email is already registered.");
            }
            throw e;
        }

        return null;
    }

    // LOGIN AN EXISTING USER
    public User login(String email, String password)
            throws SQLException, GeneralSecurityException {
           if (email == null||  email.trim().isEmpty()
              ||   password == null||  password.isEmpty()) {
            return null;
        }

        String sql = "SELECT id, full_name, email, phone, "
                + "password_hash, role, active, created_at "
                + "FROM users WHERE email = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setString(1, email.trim().toLowerCase());

            try (ResultSet rs = ps.executeQuery()) {

                if (rs.next()) {
                    String storedHash = rs.getString("password_hash");

                    if (!rs.getBoolean("active")
                           ||  !verifyPassword(password, storedHash)) {
                        return null;
                    }

                    return mapUser(rs);
                }
            }
        }

        return null;
    }

    // ADMIN: VIEW ALL USERS
    public List<User> getAllUsers() throws SQLException {

        List<User> users = new ArrayList<>();

        String sql = "SELECT id, full_name, email, phone, "
                + "role, active, created_at "
                + "FROM users ORDER BY id";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {

            while (rs.next()) {
                users.add(mapUser(rs));
            }
        }

        return users;
    }

    // ADMIN: DEACTIVATE OR REACTIVATE A USER
    public boolean updateUserStatus(long userId, boolean active)
            throws SQLException {

        if (userId <= 0) {
            throw new IllegalArgumentException("Invalid user ID.");
        }

        String sql = "UPDATE users SET active = ? WHERE id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setBoolean(1, active);
            ps.setLong(2, userId);

            return ps.executeUpdate() > 0;
        }
    }

    // CHECK WHETHER A USER ACCOUNT IS ACTIVE
    public boolean isUserActive(Long userId) throws SQLException {

        if (userId == null || userId <= 0) {
            return false;
        }

        String sql = "SELECT active FROM users WHERE id = ?";

        try (Connection con = DatabaseConnection.getConnection();
             PreparedStatement ps = con.prepareStatement(sql)) {

            ps.setLong(1, userId);

            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() && rs.getBoolean("active");
            }
        }
    }

    // HASH PASSWORD SECURELY
    private String hashPassword(String password)
            throws GeneralSecurityException {

        byte[] salt = new byte[SALT_LENGTH];
        new SecureRandom().nextBytes(salt);

        PBEKeySpec spec = new PBEKeySpec(
                password.toCharArray(), salt, ITERATIONS, KEY_LENGTH);

        byte[] hash = SecretKeyFactory
                .getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).getEncoded();

        spec.clearPassword();

        return ITERATIONS + ":"
                + Base64.getEncoder().encodeToString(salt) + ":"
                + Base64.getEncoder().encodeToString(hash);
    }

    // VERIFY PASSWORD DURING LOGIN
    private boolean verifyPassword(String password, String stored)
            throws GeneralSecurityException {

        String[] parts = stored.split(":");
        int iterations = Integer.parseInt(parts[0]);
        byte[] salt = Base64.getDecoder().decode(parts[1]);
        byte[] expectedHash = Base64.getDecoder().decode(parts[2]);

        PBEKeySpec spec = new PBEKeySpec(
                password.toCharArray(), salt, iterations,
                expectedHash.length * 8);

        byte[] actualHash = SecretKeyFactory
                .getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).getEncoded();

        spec.clearPassword();
 return MessageDigest.isEqual(expectedHash, actualHash);
    }

    // CONVERT DATABASE RESULT INTO USER OBJECT
    private User mapUser(ResultSet rs) throws SQLException {

        User user = new User();

        user.setId(rs.getLong("id"));
        user.setFullName(rs.getString("full_name"));
        user.setEmail(rs.getString("email"));
        user.setPhone(rs.getString("phone"));
        user.setRole(rs.getString("role"));
        user.setActive(rs.getBoolean("active"));
        user.setCreatedAt(rs.getTimestamp("created_at"));

        return user;
    }
}