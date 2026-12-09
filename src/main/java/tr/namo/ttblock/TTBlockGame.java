package tr.namo.ttblock;

import net.minecraft.client.MinecraftClient;
import net.minecraft.util.math.BlockPos;

public final class TTBlockGame {
    private static BlockPos target;
    private static int hp = 200;
    private static int maxHp = 200;
    private static long zeroSince = -1;
    private static int hitCooldown = 0;
    private static String lastEvent = "TikTok bağlantısı bekleniyor";
    private static String lastViewer = "";
    private TTBlockGame() {}

    public static void start(BlockPos pos) { target = pos.toImmutable(); hp = maxHp; zeroSince = -1; lastEvent = "Blok oyunu başladı"; }
    public static boolean isTarget(BlockPos pos) { return target != null && target.equals(pos); }
    public static boolean handleHit(BlockPos pos) {
        if (!isTarget(pos)) return false;
        if (zeroSince >= 0) return true;
        if (hitCooldown > 0) return true;
        hitCooldown = 2;
        hp = Math.max(0, hp - 1);
        if (hp == 0) { zeroSince = System.currentTimeMillis(); lastEvent = "Blok 0 HP! 10 saniye koru!"; }
        return true;
    }
    public static void tick(MinecraftClient client) {
        if (hitCooldown > 0) hitCooldown--;
        if (zeroSince >= 0 && System.currentTimeMillis() - zeroSince >= 10_000) {
            hp = maxHp; zeroSince = -1; lastEvent = "Başardın! Yeni tur başladı.";
            if (client.player != null) client.player.sendMessage(net.minecraft.text.Text.literal("§a[TT BLOCK] §f10 saniye tamamlandı! Yeni blok turu."), false);
        }
    }
    public static void changeHp(int delta, String viewer, String event, MinecraftClient client) {
        if (target == null) return;
        hp = Math.max(0, Math.min(999999, hp + delta));
        lastViewer = viewer == null ? "" : viewer;
        lastEvent = event + " (" + (delta >= 0 ? "+" : "") + delta + " HP)";
        if (hp == 0 && zeroSince < 0) zeroSince = System.currentTimeMillis();
        if (hp > 0) zeroSince = -1;
        if (client.player != null) client.player.sendMessage(net.minecraft.text.Text.literal("§d[TT] §f" + safe(lastViewer) + " §7" + lastEvent), false);
    }
    public static int hp() { return hp; }
    public static int maxHp() { return maxHp; }
    public static long zeroRemaining() { return zeroSince < 0 ? -1 : Math.max(0, 10 - (System.currentTimeMillis() - zeroSince) / 1000); }
    public static String lastEvent() { return lastEvent; }
    public static String lastViewer() { return lastViewer; }
    public static boolean active() { return target != null; }
    public static void setEvent(String event) { lastEvent = event; }
    private static String safe(String s) { return s == null ? "" : s.replaceAll("[^A-Za-z0-9_ğüşöçıİĞÜŞÖÇ .-]", ""); }
}