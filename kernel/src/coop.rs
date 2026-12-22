use crate::topology::{N_FACES, N_VERTS};
pub const SH: usize = 96;
pub const PATCHES: usize = N_VERTS.div_ceil(32);
pub struct Packed {
    pub dirs: alloc::vec::Vec<f32>,
    pub tris: alloc::vec::Vec<u64>,
    pub patches: alloc::vec::Vec<f32>,
}

pub fn pack(base: &[f32], faces: &[u32]) -> Packed {
    use alloc::vec::Vec;

    let dir = |i: usize| -> [f64; 3] {
        core::array::from_fn(|k| base[3 * i + k] as f64 + base[3 * (N_VERTS + i) + k] as f64)
    };
    let mut order: Vec<usize> = (0..N_VERTS).collect();
    bisect(&mut order, &dir);
    let mut renamed = alloc::vec![0u64; N_VERTS];
    for (new, &old) in order.iter().enumerate() {
        renamed[old] = new as u64;
    }

    let dirs = order
        .iter()
        .flat_map(|&i| {
            let (hi, lo) = (&base[3 * i..3 * i + 3], &base[3 * (N_VERTS + i)..3 * (N_VERTS + i) + 3]);
            [hi[0], hi[1], hi[2], 0.0, lo[0], lo[1], lo[2], 0.0]
        })
        .collect();
    let tris = faces[..3 * N_FACES]
        .as_chunks::<3>()
        .0
        .iter()
        .map(|f| renamed[f[0] as usize] | renamed[f[1] as usize] << 16 | renamed[f[2] as usize] << 32)
        .collect();
    let patches = order
        .chunks(32)
        .flat_map(|run| {
            let n = run.len() as f64;
            let mut c = [0.0f64; 3];
            for &i in run {
                let d = dir(i);
                for k in 0..3 {
                    c[k] += d[k] / n;
                }
            }
            let r = run
                .iter()
                .map(|&i| {
                    let d = dir(i);
                    libm::sqrt((0..3).map(|k| (d[k] - c[k]) * (d[k] - c[k])).sum())
                })
                .fold(0.0, f64::max);
            [c[0] as f32, c[1] as f32, c[2] as f32, (r * (1.0 + 1e-6)) as f32]
        })
        .collect();
    Packed { dirs, tris, patches }
}

/// Order `ids` into runs of 32 by cutting at the median of the widest axis,
/// over and over, with every cut on a multiple of 32.

fn bisect(ids: &mut [usize], dir: &impl Fn(usize) -> [f64; 3]) {
    let runs = ids.len().div_ceil(32);
    if runs <= 1 {
        return;
    }
    let extent = |k: usize| {
        let (lo, hi) = ids.iter().fold((f64::MAX, f64::MIN), |(lo, hi), &i| (lo.min(dir(i)[k]), hi.max(dir(i)[k])));
        hi - lo
    };
    let axis = (0..3).max_by(|&a, &b| extent(a).total_cmp(&extent(b))).unwrap_or(0);
    ids.sort_by(|&a, &b| dir(a)[axis].total_cmp(&dir(b)[axis]));
    let (left, right) = ids.split_at_mut(32 * (runs / 2));
    bisect(left, dir);
    bisect(right, dir);
}

