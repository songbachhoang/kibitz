package app.matewise.sounds

import android.media.AudioAttributes
import android.media.SoundPool
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** The board's short sounds, held in memory by a SoundPool. They mix with your music and follow the media volume. */
class BoardSoundsModule : Module() {
  private var pool: SoundPool? = null
  private val ids = mutableMapOf<String, Int>()

  override fun definition() = ModuleDefinition {
    Name("BoardSounds")

    Function("load") { load() }

    Function("play") { name: String ->
      load()
      ids[name]?.let { pool?.play(it, 1f, 1f, 1, 0, 1f) }
      Unit
    }

    OnDestroy {
      pool?.release()
      pool = null
      ids.clear()
    }
  }

  @Synchronized
  private fun load() {
    if (pool != null) return
    val assets = appContext.reactContext?.assets ?: return
    val attributes = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_GAME)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    val made = SoundPool.Builder().setMaxStreams(4).setAudioAttributes(attributes).build()
    for (file in assets.list("").orEmpty().filter { it.endsWith(".wav") }) {
      assets.openFd(file).use { ids[file.removeSuffix(".wav")] = made.load(it, 1) }
    }
    pool = made
  }
}
