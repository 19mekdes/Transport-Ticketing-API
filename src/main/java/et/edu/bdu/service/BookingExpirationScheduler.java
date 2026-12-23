package et.edu.bdu.service;

import jakarta.ejb.Schedule;
import jakarta.ejb.Singleton;
import jakarta.ejb.Startup;
import java.sql.SQLException;
import java.util.logging.Level;
import java.util.logging.Logger;

@Singleton
@Startup
public class BookingExpirationScheduler {

    private static final Logger LOGGER =
            Logger.getLogger(BookingExpirationScheduler.class.getName());

    private final BookingService bookingService = new BookingService();

    // RUN AUTOMATICALLY EVERY MINUTE
    @Schedule(
            minute = "*/1",
            hour = "*",
            persistent = false
    )
    public void expireReservations() {

        try {
            int expiredCount =
                    bookingService.expireUnpaidReservations();

            if (expiredCount > 0) {
                LOGGER.info(
                        expiredCount + " unpaid reservation(s) expired.");
            }

        } catch (SQLException e) {
            LOGGER.log(
                    Level.SEVERE,
                    "Failed to expire unpaid reservations.",
                    e
            );
        }
    }
}