package et.edu.bdu.resource;

import et.edu.bdu.model.Trip;
import et.edu.bdu.service.TripService;
import et.edu.bdu.util.ApiException;

import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Map;

@Path("/trips")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class TripResource {

    private final TripService tripService = new TripService();

    @Context
    private SecurityContext securityContext;

    private boolean isStaff() {
        return securityContext.isUserInRole("AGENT")
                || securityContext.isUserInRole("ADMIN");
    }

    private Response forbidden() {
        return Response.status(Response.Status.FORBIDDEN)
                .entity(Map.of("error",
                        "You do not have permission to perform this action."))
                .build();
    }

    @GET
    public Response getAllTrips() {
        return Response.ok(tripService.getAllTrips()).build();
    }

    @GET
    @Path("/{id}")
    public Response getTripById(@PathParam("id") Long id) {
        return Response.ok(tripService.getTripById(id)).build();
    }

    @POST
    public Response createTrip(Map<String, Object> data) {
        if (!isStaff()) {
            return forbidden();
        }

        try {
            Long routeId = Long.valueOf(data.get("routeId").toString());
            Long busId = Long.valueOf(data.get("busId").toString());

            LocalDateTime departureTime =
                    LocalDateTime.parse(data.get("departureTime").toString());

            LocalDateTime arrivalTime =
                    LocalDateTime.parse(data.get("arrivalTime").toString());

            BigDecimal fare =
                    new BigDecimal(data.get("fare").toString());

            Trip trip = tripService.createTrip(
                    routeId, busId, departureTime, arrivalTime, fare);

            return Response.status(Response.Status.CREATED)
                    .entity(trip).build();

        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(400, "Invalid trip data.");
        }
    }

    @PUT
    @Path("/{id}")
    public Response updateTrip(
            @PathParam("id") Long id,
            Map<String, Object> data) {

        if (!isStaff()) {
            return forbidden();
        }

        try {
            Long routeId = Long.valueOf(data.get("routeId").toString());
            Long busId = Long.valueOf(data.get("busId").toString());

            LocalDateTime departureTime =
                    LocalDateTime.parse(data.get("departureTime").toString());

            LocalDateTime arrivalTime =
                    LocalDateTime.parse(data.get("arrivalTime").toString());

            BigDecimal fare =
                    new BigDecimal(data.get("fare").toString());

            Trip trip = tripService.updateTrip(
                    id, routeId, busId, departureTime, arrivalTime, fare);

            return Response.ok(trip).build();

        } catch (ApiException e) {
            throw e;
        } catch (Exception e) {
            throw new ApiException(400, "Invalid trip data.");
        }
    }

    @PATCH
    @Path("/{id}/status")
    public Response updateTripStatus(
            @PathParam("id") Long id,
            Map<String, String> data) {

        if (!isStaff()) {
            return forbidden();
        }

        tripService.updateTripStatus(id, data.get("status"));

        return Response.ok(
                "Trip status updated successfully."
        ).build();
    }
}