package app.matewise.stockfish

import android.content.Context
import android.os.Handler
import android.os.HandlerThread
import androidx.annotation.Keep
import java.io.File

/**
 * The one Stockfish of the app process (sf_jni.cpp). It outlives the module object, which React
 * Native may recreate; the current module listens through [listener].
 */
object Bridge {
  const val NETWORK = "nn-1a298aa575a0.nnue"

  /** Every core but one (the app stays responsive), at most 4: past that a fixed-depth search got no faster. */
  val threads = minOf(4, maxOf(1, Runtime.getRuntime().availableProcessors() - 1))

  @Volatile var listener: ((List<String>) -> Unit)? = null

  // Written by start() (on a background thread), read by send() (on the JS thread).
  @Volatile private var startError: String? = null
  @Volatile private var started = false

  // Lines are handed to JS in batches: at once for the lines a caller waits on, otherwise after a
  // short pause, so a burst of "info" lines is one message instead of dozens.
  private val pending = ArrayList<String>()
  private var flushScheduled = false
  private val handler by lazy { Handler(HandlerThread("stockfish-lines").apply { start() }.looper) }
  private val flush = Runnable {
    val lines = synchronized(pending) {
      flushScheduled = false
      if (pending.isEmpty()) return@Runnable
      ArrayList(pending).also { pending.clear() }
    }
    listener?.invoke(lines)
  }

  init {
    System.loadLibrary("stockfishnative")
  }

  /** Starts the engine once. Returns null when it runs, or why it couldn't start. */
  @Synchronized
  fun start(context: Context): String? {
    if (started) return startError
    started = true
    val network = try {
      unpackNetwork(context)
    } catch (e: Exception) {
      return "The Stockfish network couldn't be unpacked: ${e.message}".also { startError = it }
    }
    return nativeStart(network.absolutePath, threads).also { startError = it }
  }

  fun send(command: String) {
    if (started && startError == null) nativeSend(command)
  }

  /**
   * Stockfish reads the network from a file, but in the APK it is an asset: copy it into the app's
   * files once (and again if a later version ships another network: it has another name). It goes in
   * the no-backup folder: at ~100 MB it would push the app past Auto Backup's 25 MB limit, and then
   * nothing of the app's (games, progress) would be backed up. Stockfish
   * exits the whole process if a search runs without a network, so a partial copy must never count:
   * it is written under another name and renamed only once complete, so the file existing means it
   * is whole. (The asset may be stored compressed, so its size can't be read up front.)
   */
  private fun unpackNetwork(context: Context): File {
    val dir = File(context.noBackupFilesDir, "stockfish").apply { mkdirs() }
    val target = File(dir, NETWORK)
    if (target.isFile) return target
    dir.listFiles()?.forEach { it.delete() } // older networks, or a copy cut short
    val partial = File(dir, "$NETWORK.part")
    try {
      context.assets.open(NETWORK).use { input -> partial.outputStream().use { input.copyTo(it, 1 shl 20) } }
      check(partial.renameTo(target)) { "couldn't rename the copy" }
    } finally {
      partial.delete()
    }
    return target
  }

  /** Called by the engine's threads for each line it prints. */
  @Keep
  @JvmStatic
  fun onLine(line: String) {
    val urgent = line.startsWith("bestmove") || line.startsWith("uciok") || line.startsWith("readyok")
    synchronized(pending) {
      pending.add(line)
      if (urgent) {
        handler.post(flush)
      } else if (!flushScheduled) {
        flushScheduled = true
        handler.postDelayed(flush, 30)
      }
    }
  }

  @JvmStatic private external fun nativeStart(networkPath: String, threads: Int): String?
  @JvmStatic private external fun nativeSend(command: String)
}
