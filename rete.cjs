'use strict';
const os = require('node:os');
function localAddresses() {
  return Object.values(os.networkInterfaces())
    .flat()
    .filter(
      (a) =>
        a.family === 'IPv4' &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(
          a.address,
        ),
    )
    .map((a) => a.address);
}
module.exports = { localAddresses };
