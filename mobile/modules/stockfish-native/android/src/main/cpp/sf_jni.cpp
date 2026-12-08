// Runs Stockfish's own UCI loop on a background thread (the Android twin of ios/SFEngine.mm).
// Stockfish reads commands from std::cin and prints to std::cout, so both streams are pointed at
// in-memory buffers: commands are queued for the loop to read, and each printed line is handed to
// Kotlin (Bridge.onLine), which batches them for JS.
//
// The engine source is Stockfish 19 (GPL-3), fetched by scripts/fetch-stockfish.mjs.

#include <jni.h>
#include <pthread.h>

#include <condition_variable>
#include <deque>
#include <iostream>
#include <memory>
#include <mutex>
#include <streambuf>
#include <string>

#include "attacks.h"
#include "misc.h"
#include "position.h"
#include "tune.h"
#include "uci.h"

namespace {

JavaVM*   vm            = nullptr;
jclass    bridgeClass   = nullptr;  // global ref to app.matewise.stockfish.Bridge
jmethodID onLineMethod  = nullptr;  // static void onLine(String)
std::mutex startMutex;
bool       started = false;

/// Stockfish's threads are plain pthreads: attach each to the JVM once, detach when it ends.
struct Attachment {
    JNIEnv* env = nullptr;
    ~Attachment() {
        if (env)
            vm->DetachCurrentThread();
    }
};

JNIEnv* threadEnv() {
    thread_local Attachment attachment;
    if (!attachment.env)
    {
        JNIEnv* env = nullptr;
        if (vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) == JNI_OK)
            return env;  // a Java thread: already attached, and not ours to detach
        if (vm->AttachCurrentThread(&env, nullptr) != JNI_OK)
            return nullptr;
        attachment.env = env;
    }
    return attachment.env;
}

void deliver(const std::string& line) {
    JNIEnv* env = threadEnv();
    if (!env)
        return;
    // Stockfish prints ASCII; NewStringUTF needs valid modified UTF-8, so drop anything else.
    std::string clean;
    clean.reserve(line.size());
    for (char c : line)
        if (static_cast<unsigned char>(c) < 0x80)
            clean.push_back(c);
    jstring text = env->NewStringUTF(clean.c_str());
    env->CallStaticVoidMethod(bridgeClass, onLineMethod, text);
    env->DeleteLocalRef(text);
    if (env->ExceptionCheck())
        env->ExceptionClear();
}

/// What Stockfish reads from std::cin: one queued command per line, blocking until one arrives.
class CommandBuffer: public std::streambuf {
   public:
    void push(std::string command) {
        {
            std::lock_guard<std::mutex> lock(mutex_);
            queue_.push_back(std::move(command));
        }
        ready_.notify_one();
    }

   protected:
    int_type underflow() override {
        if (gptr() < egptr())
            return traits_type::to_int_type(*gptr());
        std::unique_lock<std::mutex> lock(mutex_);
        ready_.wait(lock, [this] { return !queue_.empty(); });
        current_ = std::move(queue_.front());
        queue_.pop_front();
        current_.push_back('\n');
        setg(current_.data(), current_.data(), current_.data() + current_.size());
        return traits_type::to_int_type(*gptr());
    }

   private:
    std::mutex              mutex_;
    std::condition_variable ready_;
    std::deque<std::string> queue_;
    std::string             current_;
};

/// What Stockfish prints to std::cout: split into lines, each passed to Kotlin.
class LineBuffer: public std::streambuf {
   protected:
    int_type overflow(int_type c) override {
        if (traits_type::eq_int_type(c, traits_type::eof()))
            return traits_type::not_eof(c);
        std::lock_guard<std::mutex> lock(mutex_);
        put(traits_type::to_char_type(c));
        return c;
    }

    std::streamsize xsputn(const char* s, std::streamsize n) override {
        std::lock_guard<std::mutex> lock(mutex_);
        for (std::streamsize i = 0; i < n; ++i)
            put(s[i]);
        return n;
    }

   private:
    void put(char c) {
        if (c == '\n')
        {
            deliver(line_);
            line_.clear();
        }
        else if (c != '\r')
            line_.push_back(c);
    }

    std::mutex  mutex_;
    std::string line_;
};

CommandBuffer* commands = nullptr;  // live for the rest of the process, like the engine
LineBuffer*    output   = nullptr;

void* runLoop(void*) {
    using namespace Stockfish;
    Attacks::init();
    Position::init();
    char  name[] = "stockfish";
    char* argv[] = {name, nullptr};
    auto  uci    = std::make_unique<UCIEngine>(CommandLine(1, argv));
    Tune::init(uci->engine_options());
    uci->loop();  // returns only on "quit", which the app never sends
    return nullptr;
}

std::string toString(JNIEnv* env, jstring s) {
    const char* chars = env->GetStringUTFChars(s, nullptr);
    std::string out(chars ? chars : "");
    if (chars)
        env->ReleaseStringUTFChars(s, chars);
    return out;
}

}  // namespace

extern "C" JNIEXPORT jint JNICALL JNI_OnLoad(JavaVM* jvm, void*) {
    vm = jvm;
    JNIEnv* env = nullptr;
    if (vm->GetEnv(reinterpret_cast<void**>(&env), JNI_VERSION_1_6) != JNI_OK)
        return JNI_ERR;
    jclass local = env->FindClass("app/matewise/stockfish/Bridge");
    if (!local)
        return JNI_ERR;
    bridgeClass  = static_cast<jclass>(env->NewGlobalRef(local));
    onLineMethod = env->GetStaticMethodID(bridgeClass, "onLine", "(Ljava/lang/String;)V");
    env->DeleteLocalRef(local);
    return onLineMethod ? JNI_VERSION_1_6 : JNI_ERR;
}

/// Starts the engine once, reading the network at `networkPath`. Returns null, or why it couldn't.
extern "C" JNIEXPORT jstring JNICALL
Java_app_matewise_stockfish_Bridge_nativeStart(JNIEnv* env, jclass, jstring networkPath, jint threads) {
    std::lock_guard<std::mutex> lock(startMutex);
    if (started)
        return nullptr;

    // The streams are pointed at the buffers before the loop starts reading them; if the thread
    // can't start, they are put back and nothing is left half set up.
    commands             = new CommandBuffer();
    output               = new LineBuffer();
    std::streambuf* oldIn  = std::cin.rdbuf(commands);
    std::streambuf* oldOut = std::cout.rdbuf(output);

    // The first commands the loop reads: the network, then the thread count.
    commands->push("setoption name EvalFile value " + toString(env, networkPath));
    commands->push("setoption name Threads value " + std::to_string(threads < 1 ? 1 : threads));

    // Stockfish's own threads get 8 MB stacks; give the command loop the same.
    pthread_attr_t attr;
    pthread_attr_init(&attr);
    pthread_attr_setstacksize(&attr, 8 * 1024 * 1024);
    pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED);
    pthread_t thread;
    int       err = pthread_create(&thread, &attr, runLoop, nullptr);
    pthread_attr_destroy(&attr);
    if (err != 0)
    {
        std::cin.rdbuf(oldIn);
        std::cout.rdbuf(oldOut);
        delete commands;
        delete output;
        commands = nullptr;
        output   = nullptr;
        return env->NewStringUTF("Couldn't start the Stockfish thread.");
    }
    started = true;
    return nullptr;
}

extern "C" JNIEXPORT void JNICALL
Java_app_matewise_stockfish_Bridge_nativeSend(JNIEnv* env, jclass, jstring command) {
    {
        std::lock_guard<std::mutex> lock(startMutex);
        if (!started)
            return;
    }
    commands->push(toString(env, command));
}
