package tr.namo.ttblock;

import net.fabricmc.fabric.api.client.rendering.v1.HudRenderCallback;
import net.minecraft.client.gui.DrawContext;
import net.minecraft.client.MinecraftClient;

public final class TTOverlay {
    private TTOverlay() {}
    public static void register() {
        HudRenderCallback.EVENT.register((draw, tickCounter) -> render(MinecraftClient.getInstance(), draw));
    }
    private static void render(MinecraftClient client, DrawContext d) {
        if (client.player == null) return;
        int x = 12, y = 12, w = 176, h = TTBlockGame.active() ? 83 : 48;
        d.fill(x, y, x+w, y+h, 0xB8172420);
        d.fill(x, y, x+w, y+2, 0xFF24D98A);
        d.drawText(client.textRenderer, "§aTT BLOCK §f• namo_mc045", x+8, y+7, 0xFFFFFF, false);
        if (TTBlockGame.active()) {
            int hp = TTBlockGame.hp();
            d.drawText(client.textRenderer, "§fBlok canı: §e" + hp + " / " + TTBlockGame.maxHp(), x+8, y+23, 0xFFFFFF, false);
            d.fill(x+8, y+37, x+w-8, y+43, 0xFF37443D);
            int bar = (int)((w-16) * (hp / (float)TTBlockGame.maxHp()));
            if (bar > 0) d.fill(x+8, y+37, x+8+bar, y+43, 0xFF28DB8B);
            long remain = TTBlockGame.zeroRemaining();
            d.drawText(client.textRenderer, remain >= 0 ? "§60 HP koru: " + remain + " sn" : "§fG: hedef blok seç", x+8, y+50, 0xFFFFFF, false);
        } else d.drawText(client.textRenderer, "§7G tuşu: baktığın bloğu seç", x+8, y+25, 0xFFFFFF, false);
    }
}