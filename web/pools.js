export {target} from './target.js';
export const DEFAULT_POOL = '3DPool-Pool';
export const pools = Object.freeze({
  '3DPool-Pool': 'stratum+tcp://62.83.165.33:3032',
  '3DPool-Solo': 'stratum+tcp://62.83.165.33:3033'
});
export const poolFees = Object.freeze({'3DPool-Pool': 1, '3DPool-Solo': 1});
export const poolNames = Object.freeze([...Object.keys(pools), 'Custom']);
export const poolFeeLabel = name => Object.hasOwn(poolFees, name)
  ? poolFees[name] + '%' : 'Set by pool (unknown)';
export const reverseHex = s => s.match(/../g).reverse().join('');
