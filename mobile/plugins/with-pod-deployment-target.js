// Some pods (react-native-svg's RNSVGFilters) still declare iOS 12.4, which current Xcode refuses to
// build ("supported range is 15.0 to ..."). Raise every pod target to the app's minimum iOS version.
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MARK = '# kibitz: pod deployment target';
const MIN = '16.4';

module.exports = function withPodDeploymentTarget(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let podfile = fs.readFileSync(file, 'utf8');
      if (!podfile.includes(MARK)) {
        podfile = podfile.replace(
          /post_install do \|installer\|\n/,
          (m) =>
            m +
            `    ${MARK}\n` +
            `    installer.pods_project.targets.each do |t|\n` +
            `      t.build_configurations.each do |c|\n` +
            `        c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'] = '${MIN}' if c.build_settings['IPHONEOS_DEPLOYMENT_TARGET'].to_f < ${MIN}\n` +
            `      end\n` +
            `    end\n`
        );
        fs.writeFileSync(file, podfile);
      }
      return cfg;
    },
  ]);
};
