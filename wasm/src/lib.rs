use wasm_bindgen::prelude::*;
use numen_kernel::{host::Scanner,work};
#[wasm_bindgen]
pub struct Engine { scanner: Scanner }
#[wasm_bindgen]
impl Engine {
 #[wasm_bindgen(constructor)]
 pub fn new() -> Self { Self { scanner: Scanner::new() } }
 pub fn scan(&mut self, pre: &[u8], nonce: &[u8]) -> Result<Vec<u8>, JsValue> {
  let pre: [u8;32] = pre.try_into().map_err(|_| JsValue::from_str("prehash length"))?;
  let nonce: [u8;32] = nonce.try_into().map_err(|_| JsValue::from_str("nonce length"))?;
  let n = core::array::from_fn(|i| u64::from_le_bytes(nonce[i*8..i*8+8].try_into().unwrap()));
  Ok(self.scanner.work(&pre,&n).map(|v|v.to_vec()).unwrap_or_default())
 }
 pub fn features(&mut self, seed: &[u8]) -> Result<Vec<f64>, JsValue> {
  let seed: [u8;32] = seed.try_into().map_err(|_| JsValue::from_str("seed length"))?;
  Ok(self.scanner.features(seed).map(|v|v.to_vec()).unwrap_or_default())
 }
 pub fn body_diagnostic(&mut self) -> Vec<f64> { self.scanner.web_body().to_vec() }
 pub fn buckets(&self, features: &[f64]) -> Result<Vec<i64>, JsValue> {
  let f: [f64;23] = features.try_into().map_err(|_| JsValue::from_str("feature length"))?;
  Ok(work::quantize(&f).to_vec())
 }
 pub fn recover_work(&self, pre: &[u8], features: &[f64], buckets: &[i64], target: &[u8]) -> Result<Vec<u8>, JsValue> {
  let pre: [u8;32] = pre.try_into().map_err(|_| JsValue::from_str("prehash length"))?;
  let f: [f64;23] = features.try_into().map_err(|_| JsValue::from_str("feature length"))?;
  let b: [i64;23] = buckets.try_into().map_err(|_| JsValue::from_str("bucket length"))?;
  let t: [u8;32] = target.try_into().map_err(|_| JsValue::from_str("target length"))?;
  Ok(work::recover_work(&f,&b,&pre,&t).map(|v|v.to_vec()).unwrap_or_default())
 }
 pub fn meets_target(&self, hash: &[u8], target: &[u8]) -> Result<bool, JsValue> {
  let h: [u8;32] = hash.try_into().map_err(|_| JsValue::from_str("hash length"))?;
  let t: [u8;32] = target.try_into().map_err(|_| JsValue::from_str("target length"))?;
  Ok(work::meets(&h, &t))
 }
 pub fn hash_buckets(&self, pre: &[u8], buckets: &[i64]) -> Result<Vec<u8>, JsValue> {
  let pre: [u8;32] = pre.try_into().map_err(|_| JsValue::from_str("prehash length"))?;
  let b: [i64;23] = buckets.try_into().map_err(|_| JsValue::from_str("bucket length"))?;
  Ok(work::hash_buckets(&b, &pre).to_vec())
 }
 pub fn hash_features(&self, pre: &[u8], features: &[f64]) -> Result<Vec<u8>, JsValue> {
  let pre: [u8;32] = pre.try_into().map_err(|_| JsValue::from_str("prehash length"))?;
  let f: [f64;23] = features.try_into().map_err(|_| JsValue::from_str("feature length"))?;
  Ok(work::hash_buckets(&work::quantize(&f), &pre).to_vec())
 }
 pub fn seed(&self, pre: &[u8], nonce: &[u8]) -> Result<Vec<u8>, JsValue> {
  let pre: [u8;32] = pre.try_into().map_err(|_| JsValue::from_str("prehash length"))?;
  let nonce: [u8;32] = nonce.try_into().map_err(|_| JsValue::from_str("nonce length"))?;
  let n = core::array::from_fn(|i| u64::from_le_bytes(nonce[i*8..i*8+8].try_into().unwrap()));
  Ok(work::derive_seed(&pre,&n).to_vec())
 }
}
#[wasm_bindgen]
pub fn blank_vertices() -> Vec<f32> { numen_kernel::topology::build().0 }
#[wasm_bindgen]
pub fn blank_faces() -> Vec<u32> { numen_kernel::topology::build().1 }

#[wasm_bindgen]
pub fn geometry_parameters(seeds: &[u8]) -> Result<Vec<f32>, JsValue> {
    if seeds.len() % 32 != 0 { return Err(JsValue::from_str("seed length")); }
    let mut out = Vec::with_capacity(seeds.len() / 32 * 406);
    for seed in seeds.chunks_exact(32) {
        out.extend(numen_kernel::sculpt::Params::draw(seed.try_into().unwrap()).web_words());
    }
    Ok(out)
}

#[wasm_bindgen]
pub fn geometry_partial(seeds: &[u8]) -> Result<Vec<u32>, JsValue> {
    if seeds.len() % 32 != 0 { return Err(JsValue::from_str("seed length")); }
    let mut out = Vec::with_capacity(seeds.len()/32*158);
    for seed in seeds.chunks_exact(32) {
        let mut p: numen_kernel::sculpt::Params = unsafe { core::mem::zeroed() };
        let noise = p.fill_mode(seed.try_into().unwrap(), &mut [0u8;256], false);
        out.extend(p.web_words()[..150].iter().map(|x| x.to_bits()));
        out.extend(noise.chunks_exact(4).map(|x| u32::from_le_bytes(x.try_into().unwrap())));
    }
    Ok(out)
}

#[wasm_bindgen]
pub fn pcg_probe(seeds: &[u8]) -> Result<Vec<u32>, JsValue> {
 if seeds.len()%32 != 0 { return Err(JsValue::from_str("seed length")); }
 let mut out=Vec::with_capacity(seeds.len()/32*272);
 for seed in seeds.chunks_exact(32) {
  let mut rng=numen_kernel::rng::Rng::new(seed.try_into().unwrap());
  for _ in 0..16 { push_pair(&mut out,rng.raw_u64()); }
  for i in 0..16 {
   push_pair(&mut out,rng.unit().to_bits());
   out.push(rng.index((i*17)%256) as u32);
   push_pair(&mut out,rng.range(0.18,0.90).to_bits());
   for word in rng.next_seed().chunks_exact(4) {out.push(u32::from_le_bytes(word.try_into().unwrap()));}
   push_pair(&mut out,rng.raw_u64());
  }
 }
 Ok(out)
}

fn push_pair(out: &mut Vec<u32>, v:u64) {out.push(v as u32);out.push((v>>32) as u32);}

// Evaluate the unchanged official fBm on every blank vertex.
#[wasm_bindgen]
pub fn fbm_probe(seeds: &[u8]) -> Result<Vec<u32>, JsValue> {
 if seeds.len()%32 != 0 { return Err(JsValue::from_str("seed length")); }
 let (base, _) = numen_kernel::topology::build();
 let mut out=Vec::with_capacity(seeds.len()/32*2562);
 for seed in seeds.chunks_exact(32) {
  let p=numen_kernel::sculpt::Params::draw(seed.try_into().unwrap());
  let fbm=p.fbm();
  let lattice=numen_kernel::perlin::WebProbeLattice::new(fbm);
  for i in 0..2562 {
   let dir=core::array::from_fn(|j| numen_kernel::split::Split {hi:base[i*3+j],lo:base[7686+i*3+j]});
   out.push(fbm.get(dir,&lattice).to_bits());
  }
 }
 Ok(out)
}

// Official scalar displacement, with all potentially contributing features enabled.
#[wasm_bindgen]
pub fn deformation_probe(seeds: &[u8]) -> Result<Vec<u32>, JsValue> {
 if seeds.len()%32 != 0 { return Err(JsValue::from_str("seed length")); }
 let (base, _) = numen_kernel::topology::build();
 let mut out=Vec::with_capacity(seeds.len()/32*7686);
 for seed in seeds.chunks_exact(32) {
  let p=numen_kernel::sculpt::Params::draw(seed.try_into().unwrap());
  let lattice=numen_kernel::perlin::WebProbeLattice::new(p.fbm());
  for i in 0..2562 {
   let dir=core::array::from_fn(|j| numen_kernel::split::Split {hi:base[i*3+j],lo:base[7686+i*3+j]});
   out.extend(p.displace_with(dir,&lattice,0x3fff).map(f32::to_bits));
  }
 }
 Ok(out)
}

#[wasm_bindgen]
pub fn nonce_probe(nonce: &[u8], count: u32) -> Result<Vec<u8>, JsValue> {
 let n: [u8;32] = nonce.try_into().map_err(|_| JsValue::from_str("nonce length"))?;
 let limbs = core::array::from_fn(|i| u64::from_le_bytes(n[i*8..i*8+8].try_into().unwrap()));
 let mut out = Vec::new();
 for i in 0..count { out.extend_from_slice(&work::nonce_bytes(&work::nonce_add(&limbs, i as u64))); }
 Ok(out)
}

#[wasm_bindgen]
pub fn body_probe(vertices: &[f32]) -> Result<Vec<f64>, JsValue> {
 if vertices.len()%7686!=0 { return Err(JsValue::from_str("body vertex length")); }
 let (_,faces)=numen_kernel::topology::build();
 let mut out=Vec::new();
 for v in vertices.chunks_exact(7686) { out.extend(numen_kernel::pipeline::web_cooperative_body(v,&faces)); }
 Ok(out)
}

#[wasm_bindgen]
pub fn kahan_probe(values: &[f32]) -> Result<Vec<u32>, JsValue> {
 if values.len()%40!=0 { return Err(JsValue::from_str("Kahan input length")); }
 Ok(numen_kernel::pipeline::web_kahan_probe(values))
}

#[wasm_bindgen]
pub fn centroid_probe(values: &[f64]) -> Result<Vec<u32>, JsValue> {
 if values.len()%11!=0 { return Err(JsValue::from_str("centroid body length")); }
 let mut out=Vec::new();
 for row in values.chunks_exact(11) {
  let body: &[f64;11]=row.try_into().unwrap();
  out.extend(numen_kernel::pipeline::web_centroid(body).map(f32::to_bits));
 }
 Ok(out)
}

#[wasm_bindgen]
pub fn harmonic_probe(values: &[f32]) -> Vec<u32> {
 values.chunks_exact(3).flat_map(|v| numen_kernel::pipeline::web_harmonic_probe([v[0],v[1],v[2]]).map(f32::to_bits)).collect()
}

#[wasm_bindgen]
pub fn harmonic_accumulator_probe(values: &[f32]) -> Vec<f32> {
    let mut out = vec![0.0f32; 128*96];
    for (i,v) in values.chunks_exact(5).enumerate() {
        let lane=i%128;
        let h=numen_kernel::pipeline::web_harmonic_probe([v[0],v[1],v[2]]);
        let wr=v[3]*v[4];
        for j in 0..48 { let a=lane*96+j; out[a]=v[4].mul_add(h[j],out[a]); out[a+48]=wr.mul_add(h[j],out[a+48]); }
    }
    out
}

#[wasm_bindgen]
pub fn covariance_probe(values: &[f64]) -> Result<Vec<f64>, JsValue> {
 if values.len()%11!=0 { return Err(JsValue::from_str("covariance body length")); }
 Ok(values.chunks_exact(11).flat_map(|row| numen_kernel::pipeline::web_covariance(row.try_into().unwrap())).collect())
}

#[wasm_bindgen]
pub fn eigen_probe(values: &[f64]) -> Result<Vec<f64>, JsValue> { if values.len()%9!=0 { return Err(JsValue::from_str("eigen matrix length")); } Ok(values.chunks_exact(9).flat_map(|row| numen_kernel::pipeline::web_eigenvalues(row.try_into().unwrap())).collect()) }

#[wasm_bindgen]
pub fn volume_probe(values: &[f64]) -> Result<Vec<f64>, JsValue> {
 if values.len()%3!=0 { return Err(JsValue::from_str("volume input length")); }
 Ok(values.chunks_exact(3).flat_map(|v| { let root=numen_kernel::intrinsics::cbrt(v[0].abs()); [root, (v[1]/v[2])*(1.0/root)] }).collect())
}

#[wasm_bindgen]
pub fn assemble_probe(values: &[f64]) -> Result<Vec<f64>, JsValue> {
    if values.len()%110!=0 { return Err(JsValue::from_str("assembly input length")); }
    Ok(values.chunks_exact(110).flat_map(|row| numen_kernel::pipeline::web_assemble_probe(row.try_into().unwrap())).collect())
}

// Exact node PoScan verifier. The job target is checked separately in JS;
// difficulty one here isolates the canonical replay from target conversion.
#[wasm_bindgen]
pub fn node_verify_seal(pre: &[u8], seal: &[u8]) -> bool {
    if pre.len() != 32 || seal.len() != 64 { return false; }
    poscan::verify_seal(primitive_types::H256::from_slice(pre), seal,
        primitive_types::U256::one()).unwrap_or(false)
}

// Same full-width canonical replay as the native miner's Engine::found.
#[wasm_bindgen]
pub fn node_canonical_work(pre: &[u8], nonce: &[u8]) -> Vec<u8> {
    if pre.len() != 32 || nonce.len() != 32 { return Vec::new(); }
    let compute = poscan::Compute {
        pre_hash: primitive_types::H256::from_slice(pre),
        nonce: primitive_types::U256::from_little_endian(nonce),
    };
    compute.work().map(|h| h.0.to_vec()).unwrap_or_default()
}

#[wasm_bindgen]
pub fn warp_stream_probe(vertices: &[f32], body: &[f64]) -> Result<Vec<u32>, JsValue> {
 if vertices.len()!=7686 || body.len()!=11 {return Err(JsValue::from_str("warp stream input length"));}
 let (_,faces)=numen_kernel::topology::build();
 Ok(numen_kernel::pipeline::web_warp_stream(vertices,&faces,body.try_into().unwrap()))
}
