'use strict';
const readline = require('node:readline/promises');
const { localAddresses } = require('./rete.cjs');
async function main() {
  const addresses = ['127.0.0.1', ...localAddresses()];
  const io = readline.createInterface({ input: process.stdin, output: process.stdout });
  console.log('\nVENDICATORI D’UFFICIO  /  ARCADE\n');
  console.log('  0   Solo su questo PC');
  addresses.slice(1).forEach((a, i) => console.log('  ' + (i + 1) + '   ' + a));
  console.log(
    '\nPer giocare con i colleghi scegli il numero dell’indirizzo della VPN.\nNon usare una rete aperta. Per una prova locale premi Invio.\n',
  );
  let choice;
  do {
    choice = Number(await io.question('Numero della rete > '));
  } while (!Number.isInteger(choice) || !addresses[choice]);
  io.close();
  process.env.CLUB_HOST = addresses[choice];
  const server = require('./server.cjs');
  server.on('listening', () => {
    const address =
      process.env.CLUB_ORIGIN ||
      (process.env.CLUB_KEY && process.env.CLUB_CERT ? 'https' : 'http') +
        '://' +
        process.env.CLUB_HOST +
        ':' +
        server.address().port;
    if (process.platform === 'win32' && /^https?:\/\//.test(address))
      require('node:child_process').spawn('rundll32.exe', ['url.dll,FileProtocolHandler', address], {
        windowsHide: true,
      });
  });
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
