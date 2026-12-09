package tr.namo.ttblock;

import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.minecraft.client.MinecraftClient;
import net.minecraft.client.option.KeyBinding;
import net.minecraft.client.util.InputUtil;
import net.minecraft.util.Identifier;
import net.minecraft.util.hit.BlockHitResult;
import net.minecraft.util.math.BlockPos;
import org.lwjgl.glfw.GLFW;

public final class TTBlockMod implements ClientModInitializer {
    private static KeyBinding startKey;
    @Override public void onInitializeClient() {
        TTOverlay.register();
        KeyBinding.Category category = KeyBinding.Category.create(Identifier.of("ttblock", "main"));
        startKey = KeyBindingHelper.registerKeyBinding(new KeyBinding(
            "key.ttblock.start", InputUtil.Type.KEYSYM, GLFW.GLFW_KEY_G, category));
        ClientTickEvents.END_CLIENT_TICK.register(client -> {
            while (startKey.wasPressed()) startAtLookedBlock(client);
            TTBlockGame.tick(client);
            TTBridge.poll(client);
        });
    }
    private static void startAtLookedBlock(MinecraftClient client) {
        if (client.player == null || !(client.crosshairTarget instanceof BlockHitResult hit)) return;
        BlockPos pos = hit.getBlockPos().toImmutable();
        TTBlockGame.start(pos);
        client.player.sendMessage(net.minecraft.text.Text.literal("§a[TT BLOCK] §fHedef blok seçildi! Can: 200 HP"), false);
    }
}