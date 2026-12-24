package roam;

import java.io.IOException;
import java.sql.*;
import java.util.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.core.io.ClassPathResource;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.ObjectMapper;

@SpringBootApplication
@RestController
public class Roam {
    public static void main(String[] args) { SpringApplication.run(Roam.class, args); }

    public record Place(String id, String name, String km, String category,
                        String description, double lng, double lat) {}

    private final String url = System.getenv("ROAM_DB_URL");
    private final List<Place> samples;

    public Roam(ObjectMapper mapper) throws IOException {
        try (var stream = new ClassPathResource("places.json").getInputStream()) {
            samples = List.of(mapper.readValue(stream, Place[].class));
        }
    }

    @GetMapping("/api/v1/places")
    public List<Place> list() throws SQLException {
        if (url == null) return samples;
        var places = new ArrayList<Place>();
        try (var db = DriverManager.getConnection(url, "roam", System.getenv("ROAM_DB_PASSWORD"));
             var query = db.prepareStatement("""
                 SELECT id, name, km, category, description,
                        ST_X(location::geometry), ST_Y(location::geometry)
                 FROM places ORDER BY position, id
                 """);
             var rows = query.executeQuery()) {
            while (rows.next()) {
                places.add(new Place(rows.getString(1), rows.getString(2), rows.getString(3),
                    rows.getString(4), rows.getString(5), rows.getDouble(6), rows.getDouble(7)));
            }
        }
        return places;
    }
}
