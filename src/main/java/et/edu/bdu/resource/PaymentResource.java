 package et.edu.bdu.resource;

import et.edu.bdu.model.Payment;
import et.edu.bdu.service.PaymentService;

import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.PathParam;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

import java.sql.SQLException;

@Path("/payments")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class PaymentResource {

    private final PaymentService paymentService = new PaymentService();

    @Context
    private SecurityContext securityContext;

    // GET ALL PAYMENTS - AGENT OR ADMIN ONLY
    @GET
    public Response getAllPayments() {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            return Response.ok(
                    paymentService.getAllPayments()).build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not retrieve payments.")
                    .build();
        }
    }

    // GET PAYMENT BY ID - AGENT OR ADMIN ONLY
    @GET
    @Path("/{id}")
    public Response getPaymentById(@PathParam("id") long id) {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            Payment payment = paymentService.getPaymentById(id);

            if (payment == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity("Payment not found.")
                        .build();
            }

            return Response.ok(payment).build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not retrieve payment.")
                    .build();
        }
    }

    // CREATE PAYMENT - AGENT OR ADMIN ONLY
    @POST
    public Response createPayment(Payment payment) {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            Payment created = paymentService.createPayment(
                    payment, getAuthenticatedUserId());

            return Response.status(Response.Status.CREATED)
                    .entity(created)
                    .build();

        } catch (IllegalArgumentException e) {
            return Response.status(Response.Status.BAD_REQUEST)
                    .entity(e.getMessage())
                    .build();

        } catch (SQLException e) {

            if ("23505".equals(e.getSQLState())) {
                return Response.status(Response.Status.CONFLICT)
                        .entity("A payment already exists for this booking.")
                        .build();
            }

            if ("23503".equals(e.getSQLState())) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity("The booking or staff member does not exist.")
                        .build();
            }

            return Response.serverError()
                    .entity("Could not create payment.")
                    .build();
        }
    }

    // REFUND PAYMENT - AGENT OR ADMIN ONLY
    @PUT
    @Path("/{id}/refund")
    public Response refundPayment(@PathParam("id") long id) {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            boolean refunded = paymentService.refundPayment(id);

            if (!refunded) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity("Payment not found or already refunded.")
                        .build();
            }

            return Response.ok(
                    "Payment refunded successfully.").build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not refund payment.")
                    .build();
        }
    }
 // CHECK STAFF ROLE
    private boolean isStaff() {
        return securityContext.isUserInRole("AGENT")
                || securityContext.isUserInRole("ADMIN");
    }

    // GET AUTHENTICATED USER ID
    private long getAuthenticatedUserId() {
        return Long.parseLong(
                securityContext.getUserPrincipal().getName());
    }

    // FORBIDDEN RESPONSE
    private Response forbidden() {
        return Response.status(Response.Status.FORBIDDEN)
                .entity("You do not have permission to perform this action.")
                .build();
    }
}