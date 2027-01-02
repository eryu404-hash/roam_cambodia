package roam;

import jakarta.servlet.http.*;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.sql.*;
import java.util.*;

@RestController
public class Accounts {
    private static final int ROUNDS = 600_000;
    private static final SecureRandom RANDOM = new SecureRandom();
    private final Deque<Long> attempts = new ArrayDeque<>();
    private final String url = System.getenv("ROAM_DB_URL");
    private boolean ready;

    // Shared limit for the single-machine beta. No unbounded per-address state.
    private synchronized boolean admit() {
        long now = System.currentTimeMillis();
        while (!attempts.isEmpty() && attempts.peekFirst() <= now - 60_000) attempts.removeFirst();
        if (attempts.size() >= 12) return false;
        attempts.add(now);
        return true;
    }

    private Connection connect() throws SQLException {
        if (url != null) return DriverManager.getConnection(url,"roam",System.getenv("ROAM_DB_PASSWORD"));
        return DriverManager.getConnection("jdbc:h2:file:./.roam-data/accounts;DB_CLOSE_ON_EXIT=FALSE","sa","");
    }

    private synchronized void initialize(Connection db) throws Exception {
        if (ready) return;
        String sql = new ClassPathResource("accounts.sql").getContentAsString(StandardCharsets.UTF_8);
        try (var statement = db.createStatement()) {
            for (String step : sql.split(";")) if (!step.isBlank()) statement.execute(step);
        }
        ready = true;
    }

    private static byte[] derive(String password,byte[] salt,int rounds) throws GeneralSecurityException {
        var spec = new PBEKeySpec(password.toCharArray(),salt,rounds,256);
        try { return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded(); }
        finally { spec.clearPassword(); }
    }

    record Input(String action,String email,String password,String owner,String place,String video,List<String> ids) {}
    record Member(String id,String email) {}
    private static ResponseEntity<?> error(int status,String message) {
        return ResponseEntity.status(status).body(Map.of("error",message));
    }

    @PostMapping(value="/api/v1/account", consumes="application/json",headers="X-Roam-Local=1")
    public ResponseEntity<?> account(@RequestBody Input in,HttpServletRequest req,HttpServletResponse res) {
        res.setHeader("Cache-Control","no-store");
        if (req.getHeader("Origin") != null || req.getContentLengthLong()<1 || req.getContentLengthLong()>8192)
            return error(403,"Use the local website.");
        String action = in.action();
        if (action == null) return error(400,"Missing action.");
        HttpSession session = req.getSession(false);
        Member member = session==null ? null : (Member)session.getAttribute("member");
        if (action.equals("session") && member==null) return ResponseEntity.ok(Map.of());
        if (action.equals("logout")) {
            if (session!=null) session.invalidate();
            return ResponseEntity.ok(Map.of());
        }
        boolean auth = action.equals("register") || action.equals("login");
        if (auth && !admit()) return error(429,"Wait one minute before trying again.");
        if (!auth && member==null) return error(401,"Session expired. Sign in again.");
        if (!auth && !action.equals("session") && !member.id().equals(in.owner()))
            return error(403,"The account changed. Reload this page.");
        try (var db = connect()) {
            initialize(db);
            if (auth) {
                String email = in.email()==null ? "" : in.email().strip().toLowerCase(Locale.ROOT);
                String password = in.password();
                if (email.length()>254 || !email.matches("[^@\\s]+@[^@\\s]+[.][^@\\s]+") ||
                        password==null || password.length()<12 || password.length()>128 || password.isBlank())
                    return error(400,"Use a valid email and a password of 12–128 characters.");
                if (action.equals("register")) {
                    member = new Member(UUID.randomUUID().toString(),email);
                    byte[] salt = new byte[16];
                    RANDOM.nextBytes(salt);
                    try (var add=db.prepareStatement("INSERT INTO roam_account(id,email,salt,verifier,iterations) VALUES (?,?,?,?,?)")) {
                        add.setString(1,member.id());
                        add.setString(2,email);
                        add.setString(3,Base64.getEncoder().encodeToString(salt));
                        add.setString(4,Base64.getEncoder().encodeToString(derive(password,salt,ROUNDS)));
                        add.setInt(5,ROUNDS);
                        add.executeUpdate();
                    } catch (SQLException e) {
                        if ("23505".equals(e.getSQLState())) return error(409,"Cannot register this address. Try signing in.");
                        throw e;
                    }
                } else {
                    try (var find=db.prepareStatement("SELECT id,salt,verifier,iterations FROM roam_account WHERE email=?")) {
                        find.setString(1,email);
                        try (var row=find.executeQuery()) {
                            boolean exists=row.next();
                            var decoder=Base64.getDecoder();
                            var hash=derive(password,exists?decoder.decode(row.getString(2)):new byte[16],exists?row.getInt(4):ROUNDS);
                            if (!exists || !MessageDigest.isEqual(hash,decoder.decode(row.getString(3))))
                                return error(401,"Email or password incorrect.");
                            member=new Member(row.getString(1),email);
                        }
                    }
                }
                if (session!=null) session.invalidate();
                req.getSession(true).setAttribute("member",member);
            } else if (!action.equals("session")) {
                var failure = update(db,member.id(),in);
                if (failure!=null) return failure;
            }
            return profile(db,member);
        } catch (Exception e) {
            System.err.println("Account request failed: "+(e instanceof SQLException sql ? sql.getSQLState() : e.getClass().getSimpleName()));
            return error(503,"Account service unavailable. Try again later.");
        }
    }

    private static boolean valid(String id) {
        return id!=null && id.matches("[a-zA-Z0-9_-]{1,100}");
    }

    record ImportRow(String video, long time, List<String> ids) {}

    private List<ImportRow> history(Connection db,String owner) throws SQLException {
        var history=new ArrayList<ImportRow>();
        try(var query=db.prepareStatement("SELECT entry_key,payload FROM roam_entry WHERE owner_id=? AND entry_key LIKE 'h:%' ORDER BY payload DESC")) {
            query.setString(1,owner);
            try(var rows=query.executeQuery()){
                while(rows.next()){
                    var parts=rows.getString(2).split(":",2);
                    history.add(new ImportRow(rows.getString(1).substring(2),Long.parseLong(parts[0]),
                        parts[1].isEmpty()?List.of():List.of(parts[1].split(","))));
                }
            }
        }
        return history;
    }

    private synchronized ResponseEntity<?> update(Connection db,String owner,Input in) throws SQLException {
        String key;
        String payload=null;
        switch (in.action()) {
            case "save","remove" -> {
                if (!valid(in.place())) return error(400,"Invalid place.");
                key="p:"+in.place();
                if (in.action().equals("save")) payload="";
            }
            case "record","deleteImport" -> {
                if (in.video()==null || !in.video().matches("[0-9]{1,22}")) return error(400,"Invalid video.");
                key="h:"+in.video();
                if (in.action().equals("record")) {
                    var ids=in.ids();
                    if (ids==null || ids.size()>100) return error(400,"Invalid import size.");
                    var unique=new HashSet<String>();
                    for(String item:ids){
                        if(item==null || !item.matches("[ikn][a-zA-Z0-9_-]{1,100}") || !unique.add(item.substring(1)))
                            return error(400,"Invalid import stops.");
                    }
                    var recent=history(db,owner);
                    long last=recent.isEmpty()?0:recent.get(0).time();
                    payload=Math.max(System.currentTimeMillis(),last+1)+":"+String.join(",",ids);
                }
            }
            case "review","forget" -> {
                if (in.video()==null || !in.video().matches("[0-9]{1,22}")) return error(400,"Invalid video.");
                key="v:"+in.video();
                if (in.action().equals("review")) {
                    var ids=in.ids();
                    if (ids==null || ids.size()>100 || !ids.stream().allMatch(Accounts::valid) || new HashSet<>(ids).size()!=ids.size())
                        return error(400,"Choose up to 100 distinct places.");
                    payload=String.join(",",ids);
                }
            }
            default -> {return error(400,"Unknown action.");}
        }
        db.setAutoCommit(false);
        try (var remove=db.prepareStatement("DELETE FROM roam_entry WHERE owner_id=? AND entry_key=?");
             var add=db.prepareStatement("INSERT INTO roam_entry(owner_id,entry_key,payload) VALUES (?,?,?)")) {
            remove.setString(1,owner);
            remove.setString(2,key);
            remove.executeUpdate();
            if (payload!=null) {
                add.setString(1,owner);
                add.setString(2,key);
                add.setString(3,payload);
                add.executeUpdate();
            }
            if(in.action().equals("record")){
                var recent=history(db,owner);
                for(int i=20;i<recent.size();i++){
                    remove.setString(2,"h:"+recent.get(i).video());
                    remove.executeUpdate();
                }
            }
            db.commit();
        } catch (SQLException e) { db.rollback(); throw e; }
        db.setAutoCommit(true);
        return null;
    }

    private ResponseEntity<?> profile(Connection db,Member member) throws SQLException {
        var saved=new ArrayList<String>();
        var reviews=new HashMap<String,List<String>>();
        try (var query=db.prepareStatement("SELECT entry_key,payload FROM roam_entry WHERE owner_id=? ORDER BY entry_key")) {
            query.setString(1,member.id());
            try(var rows=query.executeQuery()){
                while(rows.next()){
                    String key=rows.getString(1), data=rows.getString(2);
                    if(key.startsWith("p:")) saved.add(key.substring(2));
                    else if(key.startsWith("v:")) reviews.put(key.substring(2),data.isEmpty()?List.of():List.of(data.split(",")));
                }
            }
        }
        return ResponseEntity.ok(Map.of("owner",member.id(),"email",member.email(),"saved",saved,"reviews",reviews,"history",history(db,member.id())));
    }
}
