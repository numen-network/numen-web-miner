import net from 'node:net';
import {lookup} from 'node:dns/promises';

const stratum = ['stratum+tcp:', 'stratum+ssl:'];
export function endpoint(address, kind, publicMode = false) {
  if (typeof address !== 'string' || address.length > 512) throw Error('Invalid endpoint');
  const u = new URL(address);
  if (u.username || u.password || u.hash) throw Error('Credentials and fragments are not supported');
  const allowed = kind === 'Custom' && !publicMode ? [...stratum, 'http:', 'https:'] : stratum;
  if (!allowed.includes(u.protocol) || !u.hostname) throw Error('Use a supported Stratum address');
  if (stratum.includes(u.protocol) &&
      (!u.port || +u.port < 1 || +u.port > 65535 || (u.pathname && u.pathname !== '/') || u.search))
    throw Error('Stratum address must contain only host and port');
  if (publicMode && kind === 'Custom' &&
      +u.port < 1024 && !(u.protocol === 'stratum+ssl:' && +u.port === 443))
    throw Error('Custom Stratum port must be 1024–65535 (or TLS port 443)');
  return u;
}

// Public mode uses only globally routable IPv4 endpoints. Reject special-use
// networks, including carrier NAT, benchmarking, documentation and multicast.
const blocked = new net.BlockList();
for (const [prefix, bits] of [
  ['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],
  ['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],
  ['192.88.99.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],
  ['203.0.113.0',24],['224.0.0.0',3]
]) blocked.addSubnet(prefix,bits);
export function publicIPv4(ip) {
  return net.isIPv4(ip) && !blocked.check(ip,'ipv4');
}
export async function resolvePublicPool(url, resolve = lookup) {
  const host = url.hostname;
  if (host.startsWith('[') || net.isIPv6(host)) throw Error('Public Custom requires a public IPv4 endpoint');
  const addresses = net.isIPv4(host) ? [{address:host}] : await resolve(host,{all:true,family:4});
  if (!addresses.length || addresses.some(row => !publicIPv4(row.address)))
    throw Error('Custom pool must resolve only to public IPv4 addresses');
  // Pin the validated numeric address for the whole session, including reconnects.
  return addresses[0].address;
}
