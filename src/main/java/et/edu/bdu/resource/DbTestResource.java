package et.edu.bdu.resource;

import et.edu.bdu.util.DatabaseConnection;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.logging.Level;
import java.util.logging.Logger;

@Path("/db-test")
public class DbTestResource {

    private static final Logger LOG = Logger.getLogger(DbTestResource.class.getName());

    @GET
    @Produces(MediaType.APPLICATION_JSON)
    public Response test() {
        String sql = "SELECT current_database() AS db, "
                + "(SELECT count(*) FROM information_schema.tables "
                + "WHERE table_schema = 'public') AS tables";
        try (Connection c = DatabaseConnection.getConnection();
             PreparedStatement ps = c.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            rs.next();
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("database", rs.getString("db"));
            body.put("tables", rs.getInt("tables"));
            return Response.ok(body).build();
        } catch (Exception e) {
            LOG.log(Level.SEVERE, "Database test failed", e);
            return Response.serverError()
                    .entity("{\"error\":\"DATABASE_ERROR\"}").build();
        }
    }
}