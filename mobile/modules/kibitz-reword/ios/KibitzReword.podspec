Pod::Spec.new do |s|
  s.name           = 'KibitzReword'
  s.version        = '1.0.0'
  s.summary        = 'On-device rewording of lesson notes with Apple Foundation Models'
  s.homepage       = 'https://github.com/songbachhoang/kibitz'
  s.license        = 'MIT'
  s.author         = 'Kibitz'
  s.source         = { git: '' }
  s.platforms      = { :ios => '15.1' }
  s.swift_version  = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  # Weak, so the app still starts on iOS versions without Foundation Models.
  s.weak_frameworks = 'FoundationModels'
  s.source_files   = '**/*.swift'
end
