package et.edu.bdu.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Properties;
import javax.crypto.SecretKey;

public class JwtUtil {

    private static final SecretKey SECRET_KEY;
    private static final long EXPIRATION_TIME = 1000L * 60 * 60 * 24;

    static {
        try {
            Properties properties = new Properties();

            try (InputStream input = JwtUtil.class.getClassLoader()
                    .getResourceAsStream("jwt.properties")) {

                if (input == null) {
                    throw new IllegalStateException("jwt.properties not found");
                }

                properties.load(input);
            }

            String secret = properties.getProperty("jwt.secret");

            if (secret == null || secret.trim().isEmpty()) {
                throw new IllegalStateException("JWT secret is missing");
            }

            byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);

            if (keyBytes.length < 32) {
                throw new IllegalStateException(
                        "JWT secret must be at least 32 bytes");
            }

            SECRET_KEY = Keys.hmacShaKeyFor(keyBytes);

        } catch (Exception e) {
            throw new IllegalStateException(
                    "Cannot initialize JWT security", e);
        }
    }

    public static String generateToken(Long userId, String email, String role) {

        return Jwts.builder()
                .subject(String.valueOf(userId))
                .claim("email", email)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))
                .signWith(SECRET_KEY)
                .compact();
    }

    public static boolean validateToken(String token) {
        try {
            Jwts.parser()
                    .verifyWith(SECRET_KEY)
                    .build()
                    .parseSignedClaims(token);

            return true;

        } catch (Exception e) {
            return false;
        }
    }

    public static Long getUserId(String token) {
        String subject = Jwts.parser()
                .verifyWith(SECRET_KEY)
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .getSubject();

        return Long.valueOf(subject);
    }

    public static String getRole(String token) {
        return Jwts.parser()
                .verifyWith(SECRET_KEY)
                .build()
                .parseSignedClaims(token)
                .getPayload()
                .get("role", String.class);
    }
}