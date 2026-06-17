const fs = require('fs');
const files = [
  'public/main.js',
  'public/components/HomePage.js',
  'public/components/DoorModule.js',
  'public/components/LightModule.js',
  'public/components/TempHumidityModule.js',
  'public/components/GasModule.js',
  'public/components/AcModule.js',
  'public/components/DeviceHub.js',
  'public/components/LoginPage.js',
  'public/components/RegisterPage.js',
  'public/components/AppHeader.js'
];
files.forEach(f => {
  try {
    new Function(fs.readFileSync(f, 'utf8'));
    console.log('OK:', f);
  } catch (e) {
    console.log('ERROR:', f, '-', e.message);
  }
});
