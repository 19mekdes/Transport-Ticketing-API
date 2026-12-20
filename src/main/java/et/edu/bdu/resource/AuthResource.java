 package et.edu.bdu.resource;

import et.edu.bdu.model.User;
import et.edu.bdu.service.UserService;
import et.edu.bdu.security.JwtUtil;

import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

import java.security.GeneralSecurityException;
import java.sql.SQLException;
import java.util.HashMap;
import java.util.Map;

@Path("/auth")
@Consumes(MediaType.APPLICATION_JSON)
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {

    private final UserService userService = new UserService();

    @Context
    private SecurityContext securityContext;

    // PASSENGER REGISTRATION
    @POST
    @Path("/register")
    public Response register(Map<String, String> request) {

        if (request == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(errorResponse("Registration details are required."))
                    .build();
        }

        try {
            User user = userService.register(
                    request.get("fullName"),
                    request.get("email"),
                    request.get("phone"),
                    request.get("password")
            );

            return Response.status(Response.Status.CREATED)
                    .entity(createUserResponse(user))
                    .build();

        } catch (IllegalArgumentException e) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(errorResponse(e.getMessage()))
                    .build();

        } catch (SQLException | GeneralSecurityException e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(errorResponse("Registration failed."))
                    .build();
        }
    }

    // USER LOGIN WITH JWT TOKEN
    @POST
    @Path("/login")
    public Response login(Map<String, String> request) {

        if (request == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(errorResponse("Email and password are required."))
                    .build();
        }

        try {
            String email = request.get("email");
            String password = request.get("password");

            if (email == null || email.trim().isEmpty()
                   ||  password == null || password.isEmpty()) {

                return Response.status(Response.Status.BAD_REQUEST)
                        .entity(errorResponse("Email and password are required."))
                        .build();
            }

            User user = userService.login(email, password);

            if (user == null) {
                return Response.status(Response.Status.UNAUTHORIZED)
                        .entity(errorResponse("Invalid email or password."))
                        .build();
            }

            if (!user.isActive()) {
                return Response.status(Response.Status.FORBIDDEN)
                        .entity(errorResponse("Your account is inactive."))
                        .build();
            }

            String token = JwtUtil.generateToken(
                    user.getId(),
                    user.getEmail(),
                    user.getRole()
            );

            Map<String, Object> response = createUserResponse(user);
            response.put("token", token);
            response.put("tokenType", "Bearer");

            return Response.ok(response).build();

        } catch (SQLException | GeneralSecurityException e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(errorResponse("Login failed."))
                    .build();
        }
    }

    // CREATE AGENT ACCOUNT (ADMIN ONLY)
    @POST
    @Path("/agents")
    public Response createAgent(Map<String, String> request) {
 if (!securityContext.isUserInRole("ADMIN")) {
            return Response.status(Response.Status.FORBIDDEN)
                    .entity(errorResponse(
                            "Only administrators can create Agent accounts."))
                    .build();
        }

        if (request == null) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(errorResponse("Agent details are required."))
                    .build();
        }

        try {
            User agent = userService.createAgent(
                    request.get("fullName"),
                    request.get("email"),
                    request.get("phone"),
                    request.get("password")
            );

            return Response.status(Response.Status.CREATED)
                    .entity(createUserResponse(agent))
                    .build();

        } catch (IllegalArgumentException e) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(errorResponse(e.getMessage()))
                    .build();

        } catch (SQLException | GeneralSecurityException e) {
            return Response.status(Response.Status.INTERNAL_SERVER_ERROR)
                    .entity(errorResponse("Agent creation failed."))
                    .build();
        }
    }

    // USER RESPONSE WITHOUT PASSWORD
    private Map<String, Object> createUserResponse(User user) {

        Map<String, Object> response = new HashMap<>();

        response.put("id", user.getId());
        response.put("fullName", user.getFullName());
        response.put("email", user.getEmail());
        response.put("phone", user.getPhone());
        response.put("role", user.getRole());
        response.put("active", user.isActive());

        return response;
    }

    // ERROR RESPONSE
    private Map<String, String> errorResponse(String message) {

        Map<String, String> response = new HashMap<>();
        response.put("error", message);

        return response;
    }
}