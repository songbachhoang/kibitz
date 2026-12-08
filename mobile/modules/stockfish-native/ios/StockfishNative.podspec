# Stockfish 19 compiled into the iOS app, as an Expo module. `ios/vendor/` (the C++ source and the
# network) is fetched by scripts/fetch-stockfish.mjs on install; it isn't in git.
Pod::Spec.new do |s|
  s.name           = 'StockfishNative'
  s.version        = '19.0.0'
  s.summary        = 'Stockfish 19 chess engine for Matewise'
  s.homepage       = 'https://github.com/songbachhoang/kibitz'
  s.license        = { type: 'GPL-3.0-or-later', file: 'vendor/Copying.txt' }
  s.author         = 'Matewise'
  s.platforms      = { ios: '16.4' }
  s.source         = { git: 'https://github.com/songbachhoang/kibitz.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '*.{h,mm,swift}', 'vendor/src/**/*.{h,cpp}'
  # Stockfish's own main() and its multi-architecture launchers aren't used: SFEngine.mm starts it.
  s.exclude_files = 'vendor/src/main.cpp', 'vendor/src/universal/**/*'
  s.public_header_files = 'SFEngine.h'
  s.resources = ['vendor/nn-1a298aa575a0.nnue']

  defines = '$(inherited) NDEBUG=1 IS_64BIT=1 NNUE_EMBEDDING_OFF=1'
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    # The engine is only usable optimised, so even debug builds compile it at -O3.
    'GCC_OPTIMIZATION_LEVEL' => '3',
    'OTHER_CPLUSPLUSFLAGS' => '$(inherited) -funroll-loops -w',
    # Stockfish's NEON code on iPhones (A11 and later: no dot-product instructions) and Apple
    # silicon simulators; the Intel simulator gets the generic code.
    'GCC_PREPROCESSOR_DEFINITIONS' => defines,
    'GCC_PREPROCESSOR_DEFINITIONS[arch=arm64]' => "#{defines} USE_POPCNT=1 USE_NEON=8",
  }
end
