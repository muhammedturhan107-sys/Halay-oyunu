package tr.namo.ttblock.mixin;

import net.minecraft.client.network.ClientPlayerInteractionManager;
import net.minecraft.util.math.BlockPos;
import net.minecraft.util.math.Direction;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import tr.namo.ttblock.TTBlockGame;

@Mixin(ClientPlayerInteractionManager.class)
public abstract class InteractionMixin {
    @Inject(method = "attackBlock", at = @At("HEAD"), cancellable = true)
    private void ttblock$damageTarget(BlockPos pos, Direction direction, CallbackInfoReturnable<Boolean> cir) {
        if (TTBlockGame.handleHit(pos)) cir.setReturnValue(true);
    }
}