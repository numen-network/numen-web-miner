# Numen Web Miner

A browser-based Proof of Scan miner for Numen Network. Mining runs on the user's device using WebAssembly (CPU) and WebGPU (GPU). The gateway connects to supported mining pools. Mining starts only after explicit user action.

## Requirements

- Node.js 22 or newer
- Rust stable with the WebAssembly target and wasm-pack
- A modern browser with WebAssembly; GPU mining requires a compatible WebGPU adapter and a secure context (HTTPS or localhost).

## Build and run locally

```sh
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked
npm run build
npm start
```

Open http://localhost:8080. Select a pool, enter a NUMN reward address, select a mining device and start mining. The first GPU pipeline compilation may take time. Compiled pipelines can be reused within the page session.

## Public deployment

Build the WASM assets before starting the gateway. Example Nginx and systemd configuration files are provided in `deploy/`. Install the project under `/opt/numen-webminer`, create the unprivileged `numen-webminer` service account, and adjust paths as needed. Configure DNS and a valid TLS certificate for `webminer.numen-network.org` before opening public access. The supplied Nginx configuration is an HTTP reverse-proxy template, not a complete TLS configuration. Keep the Node gateway bound to loopback behind the proxy.

| Environment variable | Purpose |
| --- | --- |
| `NUMEN_PUBLIC=1` | Public mode; disables local hardware APIs and custom/local mining endpoints |
| `NUMEN_ORIGIN` | Expected public origin (default: https://webminer.numen-network.org) |
| `NUMEN_MAX_SESSIONS` | Session limit (default: 32; service example: 128) |
| `PORT` | Local gateway port (default: 8080) |

Review security, proxy configuration and resource limits, and perform load testing before public launch. The configurable session limit is not a measured capacity guarantee.

## Compatibility and limitations

Windows, Linux, macOS, Android and iOS are target platforms; actual compatibility depends on browser and device capabilities. WebGPU does not guarantee access to every installed GPU. Simultaneous multi-GPU mining is not implemented. Local hardware monitoring and clock control are optional and unavailable in public mode. Mobile browsers may suspend background mining. Native CUDA/HIP reciprocal and raw spectrum bit parity across devices are not established; canonical replay validates candidate work but cannot recover every missed candidate. Cross-platform GPU, live pool and public gateway load testing remain necessary.

## Tests

```sh
npm test
```

The repository retains calculation probes, reference sources and validation utilities for reproducibility. JavaScript tests do not replace real GPU, WASM build or live consensus testing.

## Links

- [Numen Network](https://numen-network.org)
- [Wallet](https://wallet.numen-network.org)
- [Explorer](https://explorer.numen-network.org)
- [Mining software and source code](https://github.com/numen-network)

## License

MIT. Bundled third-party code retains its original license and notices.
