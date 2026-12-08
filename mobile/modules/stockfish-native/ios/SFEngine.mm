// Runs Stockfish's own UCI loop on a background thread. Stockfish reads commands from std::cin and
// prints to std::cout, so both streams are pointed at in-memory buffers: commands are queued for the
// loop to read, and printed lines are collected and handed to the app in batches.
//
// The engine source is Stockfish 19 (GPL-3), fetched by scripts/fetch-stockfish.mjs.

#import "SFEngine.h"

#include <pthread.h>

#include <condition_variable>
#include <deque>
#include <iostream>
#include <memory>
#include <mutex>
#include <streambuf>
#include <string>

#include "vendor/src/attacks.h"
#include "vendor/src/misc.h"
#include "vendor/src/position.h"
#include "vendor/src/tune.h"
#include "vendor/src/uci.h"

namespace {

/// What Stockfish reads from std::cin: one queued command per line, blocking until one arrives.
class CommandBuffer : public std::streambuf {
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

/// What Stockfish prints to std::cout: split into lines, each passed to `onLine`.
class LineBuffer : public std::streambuf {
  public:
    explicit LineBuffer(void (^onLine)(const std::string&)) : onLine_(onLine) {}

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
            onLine_(line_);
            line_.clear();
        }
        else if (c != '\r')
            line_.push_back(c);
    }

    std::mutex  mutex_;
    std::string line_;
    void (^onLine_)(const std::string&);
};

CommandBuffer* commands = nullptr;  // lives for the rest of the process, like the engine
LineBuffer*    output   = nullptr;
NSString*      startError = nil;
bool           started  = false;

// Lines are handed to the app in batches: at once for the lines a caller waits on, otherwise
// after a short pause, so a burst of "info" lines is one message instead of dozens.
dispatch_queue_t batchQueue;
NSMutableArray<NSString*>* pending;
bool flushScheduled = false;
void (^deliver)(NSArray<NSString*>*);

void flush() {
    flushScheduled = false;
    if (pending.count == 0)
        return;
    NSArray<NSString*>* lines = [pending copy];
    [pending removeAllObjects];
    deliver(lines);
}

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

}  // namespace

@implementation SFEngine

+ (NSString*)startWithNetwork:(NSString*)networkPath
                      threads:(NSInteger)threads
                      onLines:(void (^)(NSArray<NSString*>*))onLines {
    @synchronized(self) {
        if (started)
            return startError;
        started = true;

        // Stockfish exits the whole process if it searches without a network, so make sure the
        // file is there before anything else.
        if (![[NSFileManager defaultManager] isReadableFileAtPath:networkPath])
            return startError = @"The Stockfish network file is missing from the app.";

        batchQueue = dispatch_queue_create("app.matewise.stockfish.lines", DISPATCH_QUEUE_SERIAL);
        pending    = [NSMutableArray array];
        deliver    = [onLines copy];

        commands = new CommandBuffer();
        output   = new LineBuffer(^(const std::string& line) {
            NSString* text = [[NSString alloc] initWithBytes:line.data()
                                                      length:line.size()
                                                    encoding:NSUTF8StringEncoding];
            if (!text)
                return;
            BOOL urgent = [text hasPrefix:@"bestmove"] || [text hasPrefix:@"uciok"]
                       || [text hasPrefix:@"readyok"];
            dispatch_async(batchQueue, ^{
                [pending addObject:text];
                if (urgent)
                    flush();
                else if (!flushScheduled)
                {
                    flushScheduled = true;
                    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 30 * NSEC_PER_MSEC), batchQueue,
                                   ^{ flush(); });
                }
            });
        });
        std::cin.rdbuf(commands);
        std::cout.rdbuf(output);

        // The first commands the loop reads: the network, then the thread count.
        commands->push(std::string("setoption name EvalFile value ") + networkPath.UTF8String);
        commands->push("setoption name Threads value " + std::to_string(MAX(1, threads)));

        // Stockfish's own threads get 8 MB stacks; give the command loop the same.
        pthread_attr_t attr;
        pthread_attr_init(&attr);
        pthread_attr_setstacksize(&attr, 8 * 1024 * 1024);
        pthread_attr_setdetachstate(&attr, PTHREAD_CREATE_DETACHED);
        pthread_t thread;
        int       err = pthread_create(&thread, &attr, runLoop, nullptr);
        pthread_attr_destroy(&attr);
        if (err != 0)
            return startError = @"Couldn't start the Stockfish thread.";
        return nil;
    }
}

+ (void)send:(NSString*)command {
    @synchronized(self) {
        if (!started || startError || !commands)
            return;
    }
    commands->push(command.UTF8String);
}

@end
