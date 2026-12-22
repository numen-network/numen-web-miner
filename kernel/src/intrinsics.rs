#[inline(always)]
pub fn sqrtf(x: f32) -> f32 { libm::sqrtf(x) }

#[inline(always)]
pub fn floorf(x: f32) -> f32 { libm::floorf(x) }

#[inline(always)]
pub fn ceilf(x: f32) -> f32 { libm::ceilf(x) }

#[inline(always)]
pub fn fmaf(a: f32, b: f32, c: f32) -> f32 { libm::fmaf(a, b, c) }

#[inline(always)]
pub fn sqrt(x: f64) -> f64 { libm::sqrt(x) }

#[inline(always)]
pub fn round(x: f64) -> f64 { libm::round(x) }

#[inline(always)]
pub fn cbrt(x: f64) -> f64 { libm::cbrt(x) }

#[inline(always)]
pub fn acos(x: f64) -> f64 { libm::acos(x) }

#[inline(always)]
pub fn cos(x: f64) -> f64 { libm::cos(x) }

#[inline(always)]
pub fn sincos(x: f64) -> (f64, f64) { libm::sincos(x) }
