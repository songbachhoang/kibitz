# The board's short sounds, played with no delay, as an Expo module.
Pod::Spec.new do |s|
  s.name           = 'BoardSounds'
  s.version        = '1.0.0'
  s.summary        = 'Short board sounds for Matewise'
  s.homepage       = 'https://github.com/songbachhoang/kibitz'
  s.license        = 'GPL-3.0-or-later'
  s.author         = 'Matewise'
  s.platforms      = { ios: '16.4' }
  s.source         = { git: 'https://github.com/songbachhoang/kibitz.git' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = '*.swift'
  s.resource_bundles = { 'BoardSounds' => ['sounds/*.wav'] }
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
