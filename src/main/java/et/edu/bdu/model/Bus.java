package et.edu.bdu.model;

public class Bus {

    private Long id;
    private String plateNumber;
    private String model;
    private int seatCapacity;
    private boolean active;

    public Bus() {
    }

    public Bus(Long id, String plateNumber, String model,
               int seatCapacity, boolean active) {
        this.id = id;
        this.plateNumber = plateNumber;
        this.model = model;
        this.seatCapacity = seatCapacity;
        this.active = active;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getPlateNumber() {
        return plateNumber;
    }

    public void setPlateNumber(String plateNumber) {
        this.plateNumber = plateNumber;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }

    public int getSeatCapacity() {
        return seatCapacity;
    }

    public void setSeatCapacity(int seatCapacity) {
        this.seatCapacity = seatCapacity;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}