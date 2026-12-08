#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

/// Stockfish 19, compiled into the app and running on its own threads. One engine for the whole app:
/// commands go in as UCI lines, and the lines it prints come back in batches.
@interface SFEngine : NSObject

/// Starts the engine once; later calls change nothing and return the first call's result. It loads
/// the network at `networkPath` and searches on `threads` threads. `onLines` is called on a
/// background queue. Returns nil when the engine is running, or why it couldn't start.
+ (nullable NSString *)startWithNetwork:(NSString *)networkPath
                                threads:(NSInteger)threads
                                onLines:(void (^)(NSArray<NSString *> *lines))onLines;

/// Sends one UCI command, without the line break. Ignored until the engine has started.
+ (void)send:(NSString *)command;

@end

NS_ASSUME_NONNULL_END
