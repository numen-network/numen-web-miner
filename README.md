# Numen Web Miner

**Mine NUMN directly from your browser. No installation required.**

Numen Web Miner is an open-source, browser-based Proof of Scan (PoScan) mining application for Numen Network.

Mining computations are performed locally on the user's device using WebAssembly (CPU) and WebGPU (GPU), while a lightweight gateway connects the browser to supported mining pools.

Our goal is to make mining more accessible, independent of operating systems and traditional mining software.

## Start Mining

**https://miner.numen-network.org**

1. Open the web miner in a compatible browser.
2. Select 3DPool-Pool (default), 3DPool-Solo, or Custom.
3. Enter your NUMN reward address.
4. Select your mining device.
5. Start mining.

Mining begins only after explicit user action.

## Mining pools

| Selection | Stratum address | Pool fee |
|---|---|---:|
| 3DPool-Pool (default) | `stratum+tcp://62.83.165.33:3032` | 1% |
| 3DPool-Solo | `stratum+tcp://62.83.165.33:3033` | 1% |
| Custom | User-supplied TCP or TLS Stratum address | Defined by the pool (unknown) |

3DPool-Solo is pool-hosted solo mining, not direct mining against a local node. The fee displayed is the pool's configured commission, not an additional fee from the web miner. Both preset connections use unencrypted Stratum TCP as supplied by the operator. Leave the Worker name empty in Custom for pools that require wallet-only authorization. Custom also accepts TLS Stratum (`stratum+ssl://host:port`); certificate verification remains enabled.

Public Custom accepts public IPv4 or hostnames resolving exclusively to public IPv4, with port 1024–65535 (also 443 for TLS). Private, loopback, link-local and other special-purpose addresses are rejected. The resolved IP is pinned for the session; reconnect by starting a new session if the pool's IP changes. Public HTTP/WS mining endpoints are not supported. Local mode retains Custom HTTP(S) pool endpoints.

## Features

- Browser-based Proof of Scan mining
- WebAssembly CPU mining engine
- WebGPU GPU mining engine
- CPU, GPU and combined mining modes
- Solo and Pool mining
- Real-time mining statistics and GPU load targeting
- Light and dark themes
- Cross-platform architecture
- Local device computation
- No mining software installation required
- Open-source development

## Supported Platforms

| Platform | CPU Mining | GPU Mining |
|---|---|---|
| Windows | WebAssembly | WebGPU |
| Linux | WebAssembly | WebGPU |
| macOS | WebAssembly | WebGPU |
| Android | WebAssembly | Device-dependent |
| iOS | WebAssembly | Device-dependent |

These are target platforms. Actual compatibility and performance depend on browser capabilities, hardware, operating system and driver support.

GPU mining requires a compatible WebGPU adapter and a secure context (HTTPS or localhost).

## Architecture

Numen Web Miner consists of three primary components:

- **CPU Engine:** Executes Proof of Scan computations using WebAssembly.
- **GPU Engine:** Accelerates mining computations using WebGPU.
- **Mining Gateway:** Provides communication between the browser and supported mining pools.

Mining computations are performed on the user's hardware rather than on the gateway server.

## Build and Run Locally

### Requirements

- Node.js 22 or newer
- Rust stable
- WebAssembly compilation target
- wasm-pack
- A modern browser with WebAssembly support
- WebGPU support for GPU mining

### Build

```bash
rustup target add wasm32-unknown-unknown
cargo install wasm-pack --locked
npm run build
```

### Start

```bash
npm start
```

Open:

http://localhost:8080

The GPU pipelines compile only after Start mining, and can be reused during the current page session. During startup a preparation panel above the mining controls displays the actual number of compiled pipelines, elapsed preparation time, and the current stage. The first compilation may take several minutes depending on the browser, GPU and driver. Keep the tab open; mining begins automatically once the engine is ready and the pool supplies a job. The progress count is not a time estimate. CPU workers initialize before mining starts. Batch size adapts to each device's measured execution time, with shorter work packets on slow GPUs. GPU candidate canonical replay remains enabled.

## Public Deployment

Build the WebAssembly assets before starting the gateway.

Example Nginx and systemd configurations are available in the `deploy/` directory.

The recommended installation directory is:

```text
/opt/numen-webminer
```

Run the gateway using an unprivileged `numen-webminer` service account and keep the Node.js gateway bound to loopback behind a reverse proxy.

Configure DNS and a valid TLS certificate before enabling public access.

The supplied Nginx configuration is an HTTP reverse-proxy template and requires additional TLS configuration for production deployment.

### Environment Variables

| Variable | Description |
|---|---|
| `NUMEN_PUBLIC=1` | Enables public mode, disables local hardware endpoints, and restricts Custom to validated public Stratum endpoints. |
| `NUMEN_ORIGIN` | Exact public origin, including any non-default HTTPS port. Defaults to https://miner.numen-network.org |
| `NUMEN_MAX_SESSIONS` | Configurable session limit. Default: 32; service example: 128. |
| `PORT` | Local gateway port. Default: 8080. |

When serving on a non-default HTTPS port, set `NUMEN_ORIGIN` to the complete browser origin (for example, `https://62.83.165.33:8444` for the tested IP deployment). Preserve the original host and port in the reverse proxy using `proxy_set_header Host $http_host;`. Use a trusted certificate valid for the public IP or domain.

Review security settings, proxy configuration and resource limits before production deployment.

The configured session limit does not represent a verified gateway capacity. Production capacity should be established through load testing.

## Security and User Control

- Mining requires explicit user action.
- Mining computations run on the user's device.
- Public mode disables local hardware control APIs.
- Public mode allows only validated public Stratum endpoints for Custom; never expose local hardware APIs or run the gateway as root. In addition to the application checks, configure an outbound firewall to deny private/internal and provider metadata networks, and monitor connection usage.
- GPU mining requires HTTPS or localhost.
- Hardware utilization and mining performance depend on device and browser capabilities.

## Compatibility and Current Limitations

Numen Web Miner is under active development.

- WebGPU performance may differ from native CUDA and HIP mining engines.
- Browser APIs may not expose every installed GPU.
- Simultaneous multi-GPU mining is not currently implemented.
- The dashboard intentionally omits GPU temperature, hardware utilization, power, frequency and manual clock controls. GPU Load Target configures mining work duty, not a measured whole-device utilization percentage. Public mode still disables all local hardware APIs.
- Mobile browsers may suspend mining when running in the background.
- Native CUDA/HIP reciprocal and raw spectrum bit parity across devices have not yet been established.
- Canonical replay validates candidate work but cannot recover every missed candidate.
- Cross-platform GPU validation, live pool testing and public gateway load testing remain necessary.

## Testing and Validation

Run the JavaScript test suite:

```bash
npm test
```

The repository includes calculation probes, reference implementations and validation utilities to support reproducibility and continued development.

JavaScript tests do not replace real GPU testing, WebAssembly build verification or live network consensus validation.

## Release validation

Run `npm test` for regression tests including preset addresses and fees, public Custom validation, simulated Stratum job/share exchange, GPU batch adaptation, nonce continuity, and CPU worker scheduling. Hardware hashrate and live acceptance must be measured separately in a real browser with a WASM build and a compatible GPU.

## Contributing

Contributions, performance improvements, bug reports and cross-platform compatibility testing are welcome.

Developers can contribute to:

- WebGPU performance optimization
- WebAssembly performance optimization
- Cross-platform compatibility
- Mining calculation accuracy
- Browser hardware detection
- Gateway scalability
- User experience improvements

## Numen Network

Numen Network is a Layer 1 blockchain powered by Proof of Scan, a consensus mechanism built around three-dimensional geometry and computational verification.

Numen Web Miner is part of the broader effort to make participation in the Numen ecosystem more accessible.

## Official Links

- **Website:** https://numen-network.org
- **Web Miner:** https://miner.numen-network.org
- **Wallet:** https://wallet.numen-network.org
- **Explorer:** https://explorer.numen-network.org
- **GitHub:** https://github.com/numen-network
- **X:** https://x.com/NumenOnchain
- **Telegram:** https://t.me/numen_network

## License

MIT License.

Bundled third-party code retains its original licenses and notices.

---

**No installation. No dedicated mining software. Just your browser.**

Built for an open and accessible mining ecosystem.
