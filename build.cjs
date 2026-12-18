const fs = require('node:fs');
const read = file => fs.readFileSync(file, 'utf8');
const font = fs.readFileSync('Nunito.ttf').toString('base64');
const style = read('style.css').replace('Nunito.ttf', 'data:font/ttf;base64,' + font);
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>' + style + '</style>')
  .replace(/<script src="([\w.]+)"><\/script>/g, (_, file) => '<script>\n' + read(file) + '\n</script>');
fs.writeFileSync('Gap-Giay.html', html + '\n<!--\n' + read('OFL.txt') + '\n-->');
fs.mkdirSync('public',{recursive:true});
fs.copyFileSync('Gap-Giay.html','public/index.html');
