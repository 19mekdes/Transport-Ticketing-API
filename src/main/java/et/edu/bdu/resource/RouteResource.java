package et.edu.bdu.resource;

import et.edu.bdu.model.Route;
import et.edu.bdu.service.RouteService;
import jakarta.ws.rs.*;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;

import java.util.List;
import java.util.Map;

@Path("/routes")
@Produces(MediaType.APPLICATION_JSON)
@Consumes(MediaType.APPLICATION_JSON)
public class RouteResource {

    private final RouteService routeService = new RouteService();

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
    public List<Route> getAllRoutes() {
        return routeService.getAllRoutes();
    }

    @GET
    @Path("/{id}")
    public Route getRouteById(@PathParam("id") Long id) {
        return routeService.getRouteById(id);
    }

    @POST
    public Response createRoute(Map<String, String> data) {
        if (!isStaff()) {
            return forbidden();
        }

        Route route = routeService.createRoute(
                data.get("originCity"),
                data.get("destinationCity")
        );

        return Response.status(Response.Status.CREATED)
                .entity(route)
                .build();
    }

    @PUT
    @Path("/{id}")
    public Response updateRoute(
            @PathParam("id") Long id,
            Map<String, String> data) {

        if (!isStaff()) {
            return forbidden();
        }

        Route route = routeService.updateRoute(
                id,
                data.get("originCity"),
                data.get("destinationCity")
        );

        return Response.ok(route).build();
    }

    @DELETE
    @Path("/{id}")
    public Response deactivateRoute(@PathParam("id") Long id) {
        if (!isStaff()) {
            return forbidden();
        }

        routeService.deactivateRoute(id);
        return Response.noContent().build();
    }

    @POST
    @Path("/{id}/activate")
    public Response activateRoute(@PathParam("id") Long id) {
        if (!isStaff()) {
            return forbidden();
        }

        routeService.activateRoute(id);

        return Response.ok(
                Map.of("message", "Route activated successfully.")
        ).build();
    }
}