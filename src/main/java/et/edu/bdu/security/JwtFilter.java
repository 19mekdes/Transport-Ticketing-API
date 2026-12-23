 package et.edu.bdu.security;

import et.edu.bdu.service.UserService;

import jakarta.annotation.Priority;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;

import java.io.IOException;
import java.security.Principal;
import java.sql.SQLException;

@Provider
@Priority(Priorities.AUTHENTICATION)
public class JwtFilter implements ContainerRequestFilter {

    private final UserService userService = new UserService();

    @Override
    public void filter(ContainerRequestContext requestContext)
            throws IOException {

        String path = requestContext.getUriInfo().getPath();

        // Allow registration and login without authentication
        if (path.equals("auth/register") || path.equals("auth/login")) {
            return;
        }

        String authorization =
                requestContext.getHeaderString("Authorization");

        if (authorization == null
              ||   !authorization.startsWith("Bearer ")) {
            abortRequest(requestContext,
                    Response.Status.UNAUTHORIZED,
                    "Authentication token is required.");
            return;
        }

        String token = authorization.substring(7).trim();

        if (token.isEmpty() || !JwtUtil.validateToken(token)) {
            abortRequest(requestContext,
                    Response.Status.UNAUTHORIZED,
                    "Invalid or expired token.");
            return;
        }

        try {
            Long userId = JwtUtil.getUserId(token);
            String role = JwtUtil.getRole(token);

            if (userId == null || role == null) {
                abortRequest(requestContext,
                        Response.Status.UNAUTHORIZED,
                        "Invalid authentication token.");
                return;
            }

            // Check current account status in the database
            boolean active = userService.isUserActive(userId);

            if (!active) {
                abortRequest(requestContext,
                        Response.Status.FORBIDDEN,
                        "Your account is inactive.");
                return;
            }

            SecurityContext securityContext = new SecurityContext() {

                @Override
                public Principal getUserPrincipal() {
                    return () -> String.valueOf(userId);
                }

                @Override
                public boolean isUserInRole(String requestedRole) {
                    return role.equalsIgnoreCase(requestedRole);
                }

                @Override
                public boolean isSecure() {
                    return requestContext.getUriInfo()
                            .getRequestUri()
                            .getScheme()
                            .equalsIgnoreCase("https");
                }

                @Override
                public String getAuthenticationScheme() {
                    return "Bearer";
                }
            };

            requestContext.setSecurityContext(securityContext);
            requestContext.setProperty("userId", userId);
            requestContext.setProperty("userRole", role);

        } catch (Exception e) {
            abortRequest(requestContext,
                    Response.Status.UNAUTHORIZED,
                    "Invalid authentication token.");
        }
    }

    private void abortRequest(
            ContainerRequestContext requestContext,
            Response.Status status,
            String message) {
 requestContext.abortWith(
                Response.status(status)
                        .type(MediaType.APPLICATION_JSON)
                        .entity(java.util.Map.of("error", message))
                        .build()
        );
    }
}