# Numen Web Miner v1.1.2

- Simplified the web mining dashboard by removing GPU frequency mode, manual clock controls, frequency/temperature/utilization gauges, power and efficiency readings.
- Retained GPU selection, GPU load target, applied duty and batch information, hashrate, share statistics, and the v1.1.1 preparation panel.
- Removed the local hardware monitoring and frequency-control scripts from the web miner page. No fabrication of hardware readings. The existing optional local backend helpers remain unreferenced by the dashboard; public mode continues to reject local hardware API requests.
- No changes to PoScan calculation code, WebAssembly, WebGPU shaders, or configured mining pools.
- Clarified reverse-proxy origin configuration for deployments using a non-default HTTPS port.

# Numen Web Miner v1.1.1

- Added a prominent preparation panel immediately above the mining buttons in both themes.
- Displays real GPU pipeline completion counts, a progress bar, elapsed startup time, and a clear notice that mining begins automatically after preparation. No estimated completion percentage or fabricated ETA.
- Distinguishes CPU/GPU initialization, shader compilation, finalization, pool connection, first completed batch, GPU recovery, stopping and startup errors. GPU initialization retains concurrent compilation, and a paint opportunity makes the notice visible before shader work begins.
- Stop during preparation prevents new mining work; a pending browser/driver compilation may still need to finish.
- Preserved existing pool configuration, fee labels and PoScan calculations. Added tests for pipeline progress, error behavior and preparation states.
- In the editing environment the JavaScript test suite passed; a real browser/GPU run remains to be verified locally.

# Numen Web Miner v1.1.0

## Mining pools
- Default: 3DPool-Pool, TCP port 3032; 3DPool-Solo, TCP port 3033. Both use the operator-supplied host 62.83.165.33 and display the configured 1% fee.
- Replaced the legacy presets with Custom, accepting user-supplied Stratum TCP/TLS addresses in public mode. Blank worker name in Custom permits wallet-only authorization. Custom fees are explicitly unknown.
- Public Custom endpoint validation requires public IPv4, pins the resolved address, rejects local/special networks and limits ports. TLS certificate validation is preserved. Deploy with outbound firewall controls and an unprivileged service account.
- Corrected the default production origin/domain to miner.numen-network.org.

## Performance and reliability
- GPU compilation only on explicit Start; compiled pipelines are cached for subsequent starts. The unused standalone seed pipeline is skipped when the direct GPU seed stage is active.
- Device-sensitive GPU batch scheduling, including batches as small as one nonce and mobile-specific latency targets. Avoid changing physical batch size inside an already-reserved group, reducing unnecessary buffer reallocation.
- Count completed in-flight work even if a new clean job arrives. Canonical candidate replay and target validation remain intact.
- CPU workers initialize before connecting and calibrate their batch size independently to reduce message overhead while maintaining responsiveness.
- Avoid duplicate nonce ranges when the same job returns after a temporary disconnection.
- Use sequence-numbered SSE snapshots and less frequent HTTP keepalives when SSE is healthy; reject older responses, render share rows only on changes, and reduce idle hardware polling.
- Cancel CPU worker requests and duty waits on Stop. Preserve the GPU device/pipeline cache when safe. Continue mining after transient share-response failures without blindly resubmitting potentially accepted work.
- No changes to PoScan mathematical kernels, WGSL arithmetic or Rust consensus implementation.

## Verification
- Node.js 24: 177 JavaScript tests passed, including a simulated local Stratum handshake, authorization, job, accepted share, duplicate/stale suppression, stop, both preset gateway routes, Custom public route and private address rejection.
- Actual public 3DPool connections were not made during tests. The mock gateway intercepts upstream connections; no real work or shares are submitted.
- WASM build was not run successfully in the editing environment because Rust and wasm-pack are unavailable. Browser smoke test could not launch because the Chromium executable is unavailable. Real browser CPU/GPU hashrate, shader compilation and actual pool acceptance therefore remain unverified; build and test them on the deployment host.
