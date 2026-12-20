package et.edu.bdu.resource;

import et.edu.bdu.model.Bus;
import et.edu.bdu.service.BusService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

import java.util.List;
import java.util.Map;

@Path("/buses")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class BusResource {

    private final BusService busService = new BusService();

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
    public List<Bus> getAllBuses() {
        return busService.getAllBuses();
    }

    @GET
    @Path("/{id}")
    public Bus getBusById(@PathParam("id") Long id) {
        return busService.getBusById(id);
    }

    @POST
    public Response createBus(Map<String, Object> data) {
        if (!isStaff()) {
            return forbidden();
        }

        String plateNumber = (String) data.get("plateNumber");
        String model = (String) data.get("model");

        int seatCapacity;
        try {
            seatCapacity = Integer.parseInt(
                    String.valueOf(data.get("seatCapacity"))
            );
        } catch (Exception e) {
            throw new WebApplicationException(
                    "Seat capacity must be a valid number.",
                    Response.Status.BAD_REQUEST
            );
        }

        Bus bus = busService.createBus(
                plateNumber, model, seatCapacity
        );

        return Response.status(Response.Status.CREATED)
                .entity(bus)
                .build();
    }

    @PUT
    @Path("/{id}")
    public Response updateBus(
            @PathParam("id") Long id,
            Map<String, Object> data) {

        if (!isStaff()) {
            return forbidden();
        }

        String plateNumber = (String) data.get("plateNumber");
        String model = (String) data.get("model");

        int seatCapacity;
        try {
            seatCapacity = Integer.parseInt(
                    String.valueOf(data.get("seatCapacity"))
            );
        } catch (Exception e) {
            throw new WebApplicationException(
                    "Seat capacity must be a valid number.",
                    Response.Status.BAD_REQUEST
            );
        }

        Bus bus = busService.updateBus(
                id, plateNumber, model, seatCapacity
        );

        return Response.ok(bus).build();
    }

    @DELETE
    @Path("/{id}")
    public Response deactivateBus(@PathParam("id") Long id) {
        if (!isStaff()) {
            return forbidden();
        }

        busService.deactivateBus(id);
        return Response.noContent().build();
    }

    @POST
    @Path("/{id}/activate")
    public Response activateBus(@PathParam("id") Long id) {
        if (!isStaff()) {
            return forbidden();
        }

        busService.activateBus(id);

        return Response.ok(
                Map.of("message", "Bus activated successfully.")
        ).build();
    }
}