export {target} from "./target.js";
export const pools={AxeHub:'stratum+tcp://numen.pool.axehub.app:4343',DiffPool:'http://stratum.diffpool.xyz:8010',"Local Node SOLO":"ws://127.0.0.1:9944",NinjaRaider:'stratum+ssl://numen.ninjaraider.com:44961','NitoPool PPLNSBF (Pool)':'stratum+ssl://stratum.nitopool.online:3027','NitoPool SOLO – Low':'stratum+ssl://stratum.nitopool.online:3023','NitoPool SOLO – High':'stratum+ssl://stratum.nitopool.online:3024',RPlant:'stratum+ssl://eu.rplant.xyz:17189'};
export const reverseHex=s=>s.match(/../g).reverse().join('');
