package app.matewise.stockfish

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Stockfish 19 compiled into the app (see Bridge.kt and sf_jni.cpp). Same API as the iOS module,
 * except that start() resolves asynchronously. */
class StockfishNativeModule : Module() {
  private val listener: (List<String>) -> Unit = { lines -> sendEvent("onLines", mapOf("lines" to lines)) }

  override fun definition() = ModuleDefinition {
    Name("StockfishNative")

    Events("onLines")

    OnCreate {
      Bridge.listener = listener
    }

    // Only if it's still ours: after a reload the new module may already have set its own.
    OnDestroy {
      if (Bridge.listener === listener) Bridge.listener = null
    }

    Function("info") {
      mapOf("name" to "Stockfish 19", "network" to Bridge.NETWORK, "threads" to Bridge.threads)
    }

    // Resolves to null once the engine is running, or why it couldn't start. Async: on first launch
    // it unpacks the 98 MB network, which mustn't block the JS thread.
    AsyncFunction("start") { ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      Bridge.start(context)
    }

    Function("send") { command: String ->
      Bridge.send(command)
    }
  }
}
