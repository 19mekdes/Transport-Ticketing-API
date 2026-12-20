 package et.edu.bdu.resource;

import et.edu.bdu.model.Booking;
import et.edu.bdu.service.BookingService;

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

@Path("/bookings")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class BookingResource {

    private final BookingService bookingService = new BookingService();

    @Context
    private SecurityContext securityContext;

    // GET ALL BOOKINGS - AGENT OR ADMIN ONLY
    @GET
    public Response getAllBookings() {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            return Response.ok(bookingService.getAllBookings()).build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not retrieve bookings.")
                    .build();
        }
    }

    // GET BOOKING BY ID
    @GET
    @Path("/{id}")
    public Response getBookingById(@PathParam("id") long id) {

        try {
            Booking booking;

            if (isStaff()) {
                booking = bookingService.getBookingById(id);

            } else if (isPassenger()) {
                booking = bookingService.getBookingById(
                        id, getAuthenticatedUserId());

            } else {
                return forbidden();
            }

            if (booking == null) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity("Booking not found.")
                        .build();
            }

            return Response.ok(booking).build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not retrieve booking.")
                    .build();
        }
    }

    // GET BOOKED SEATS FOR A TRIP
    @GET
    @Path("/trip/{tripId}/booked-seats")
    public Response getBookedSeats(@PathParam("tripId") long tripId) {

        if (!isPassenger() && !isStaff()) {
            return forbidden();
        }

        try {
            return Response.ok(
                    bookingService.getBookedSeats(tripId)
            ).build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not retrieve booked seats.")
                    .build();
        }
    }

    // CREATE A PASSENGER RESERVATION
    @POST
    public Response createReservation(Booking booking) {

        if (!isPassenger()) {
            return forbidden();
        }

        try {
            Booking created = bookingService.createReservation(
                    booking, getAuthenticatedUserId());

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
                        .entity("This seat is already booked for this trip.")
                        .build();
            }

            if ("23503".equals(e.getSQLState())) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity("The trip does not exist.")
                        .build();
            }

            return Response.serverError()
                    .entity("Could not create booking.")
                    .build();
        }
    }

    // CREATE A WALK-IN BOOKING - AGENT OR ADMIN ONLY
    @POST
    @Path("/walk-in")
    public Response createWalkInBooking(Booking booking) {
 if (!isStaff()) {
            return forbidden();
        }

        try {
            Booking created = bookingService.createWalkInBooking(
                    booking, getAuthenticatedUserId());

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
                        .entity("This seat is already booked for this trip.")
                        .build();
            }

            if ("23503".equals(e.getSQLState())) {
                return Response.status(Response.Status.BAD_REQUEST)
                        .entity("The trip does not exist.")
                        .build();
            }

            return Response.serverError()
                    .entity("Could not create walk-in booking.")
                    .build();
        }
    }

    // CANCEL PASSENGER'S OWN RESERVATION
    @PUT
    @Path("/{id}/cancel")
    public Response cancelBooking(@PathParam("id") long id) {

        if (!isPassenger()) {
            return forbidden();
        }

        try {
            boolean cancelled = bookingService.cancelBooking(
                    id, getAuthenticatedUserId());

            if (!cancelled) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity("Booking not found or cannot be cancelled.")
                        .build();
            }

            return Response.ok(
                    "Booking cancelled successfully.").build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not cancel booking.")
                    .build();
        }
    }

    // CHECK IN A PASSENGER - AGENT OR ADMIN ONLY
    @PUT
    @Path("/{id}/check-in")
    public Response checkInBooking(@PathParam("id") long id) {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            boolean checkedIn = bookingService.checkInBooking(id);

            if (!checkedIn) {
                return Response.status(Response.Status.NOT_FOUND)
                        .entity("Booking not found or cannot be checked in.")
                        .build();
            }

            return Response.ok(
                    "Passenger checked in successfully.").build();

        } catch (SQLException e) {
            return Response.serverError()
                    .entity("Could not check in passenger.")
                    .build();
        }
    }

    // CHECK AUTHENTICATED USER ROLE
    private boolean isPassenger() {
        return securityContext.isUserInRole("PASSENGER");
    }

    private boolean isStaff() {
        return securityContext.isUserInRole("AGENT")
                || securityContext.isUserInRole("ADMIN");
    }

    // GET AUTHENTICATED USER ID FROM JWT SECURITY CONTEXT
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