package tr.namo.ttblock;

import net.minecraft.client.MinecraftClient;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

public final class TTBridge {
    private static final HttpClient HTTP = HttpClient.newBuilder().connectTimeout(Duration.ofMillis(500)).build();
    private static final AtomicBoolean BUSY = new AtomicBoolean(false);
    private static long lastPoll = 0;
    private static boolean warned = false;
    private TTBridge() {}
    public static void poll(MinecraftClient client) {
        if ((System.currentTimeMillis() - lastPoll) < 900 || !BUSY.compareAndSet(false, true)) return;
        lastPoll = System.currentTimeMillis();
        HttpRequest req = HttpRequest.newBuilder(URI.create("http://127.0.0.1:8787/events")).timeout(Duration.ofSeconds(2)).GET().build();
        HTTP.sendAsync(req, HttpResponse.BodyHandlers.ofString()).whenComplete((res, err) -> {
            BUSY.set(false);
            if (err != null || res == null || res.statusCode() != 200) return;
            try {
                JsonObject obj = JsonParser.parseString(res.body()).getAsJsonObject();
                if (!obj.has("events")) return;
                for (var element : obj.getAsJsonArray("events")) {
                    JsonObject e = element.getAsJsonObject();
                    String type = e.has("type") ? e.get("type").getAsString() : "gift";
                    String user = e.has("user") ? e.get("user").getAsString() : "TikTok";
                    String name = e.has("name") ? e.get("name").getAsString() : type;
                    int amount = e.has("amount") ? e.get("amount").getAsInt() : 1;
                    client.execute(() -> handle(client, type, user, name, amount));
                }
                warned = false;
            } catch (Exception ignored) {}
        });
    }
    private static void handle(MinecraftClient client, String type, String user, String name, int amount) {
        if (client.player == null) return;
        switch (type) {
            case "follow" -> {
                TTBlockGame.changeHp(-10, user, "Takip etti! Blok -10 HP", client);
                client.player.networkHandler.sendChatCommand("summon minecraft:zombie ~ ~1 ~ {CustomName:'\"TikTok Takipçisi\"'}");
            }
            case "like" -> TTBlockGame.changeHp(-Math.min(20, Math.max(1, amount / 10)), user, "Beğeni", client);
            case "share" -> TTBlockGame.changeHp(-15, user, "Paylaşım", client);
            default -> TTBlockGame.changeHp(Math.min(100, Math.max(1, amount * 5)), user, "Hediye: " + name, client);
        }
    }
}