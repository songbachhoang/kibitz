package app.matewise.stockfish

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Stockfish 19 compiled into the app (see Bridge.kt and sf_jni.cpp). Same API as the iOS module. */
class StockfishNativeModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("StockfishNative")

    Events("onLines")

    OnCreate {
      Bridge.listener = { lines -> sendEvent("onLines", mapOf("lines" to lines)) }
    }

    OnDestroy {
      Bridge.listener = null
    }

    Function("info") {
      mapOf("name" to "Stockfish 19", "network" to Bridge.NETWORK, "threads" to Bridge.threads)
    }

    // Returns null once the engine is running, or why it couldn't start.
    Function("start") { ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      Bridge.start(context)
    }

    Function("send") { command: String ->
      Bridge.send(command)
    }
  }
}
