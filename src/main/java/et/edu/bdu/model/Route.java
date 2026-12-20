package et.edu.bdu.model;

public class Route {

    private Long id;
    private String originCity;
    private String destinationCity;
    private boolean active;

    public Route() {
    }

    public Route(Long id, String originCity,
                 String destinationCity, boolean active) {
        this.id = id;
        this.originCity = originCity;
        this.destinationCity = destinationCity;
        this.active = active;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getOriginCity() {
        return originCity;
    }

    public void setOriginCity(String originCity) {
        this.originCity = originCity;
    }

    public String getDestinationCity() {
        return destinationCity;
    }

    public void setDestinationCity(String destinationCity) {
        this.destinationCity = destinationCity;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}