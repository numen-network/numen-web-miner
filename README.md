# Numen Web Miner

**Mine NUMN directly from your browser. No installation required.**

Numen Web Miner is an open-source, browser-based Proof of Scan (PoScan) mining application for Numen Network.

Mining computations are performed locally on the user's device using WebAssembly (CPU) and WebGPU (GPU), while a lightweight mining gateway connects the browser to compatible mining pools.

Our goal is to make mining accessible across devices and operating systems without requiring dedicated mining software.

## Start Mining

**https://miner.numen-network.org**

1. Open the web miner in a compatible browser.
2. Select a mining pool.
3. Enter your NUMN reward address.
4. Select CPU, GPU, or CPU + GPU.
5. Configure your mining preferences.
6. Start mining.

Mining begins only after explicit user action.

## Features

- Browser-based Proof of Scan mining
- WebAssembly CPU mining engine
- WebGPU GPU mining engine
- CPU, GPU, and combined mining modes
- Pool and pool-hosted solo mining
- Custom mining pool support
- Adaptive mining batch sizes
- Configurable GPU load target
- Real-time mining statistics
- Automatic hardware detection
- Light and dark themes
- Cross-platform architecture
- Local device computation
- No mining software installation required
- No additional web miner commission
- Open-source development

## Mining Pools

| Pool | Stratum Address | Pool Fee |
| --- | --- | --- |
| 3DPool-Pool (Default) | `stratum+tcp://62.83.165.33:3032` | 1% |
| 3DPool-Solo | `stratum+tcp://62.83.165.33:3033` | 1% |
| Custom | User-defined Stratum endpoint | Pool-dependent |

3DPool is an independently operated mining pool. Users are free to connect to other compatible mining pools through the Custom option.

3DPool-Solo provides pool-hosted solo mining rather than direct mining against a local node.

The web miner does not charge an additional mining commission. Only the selected mining pool's fees apply.

Both preset connections use unencrypted Stratum TCP.

Custom supports:

- TCP Stratum: `stratum+tcp://host:port`
- TLS Stratum: `stratum+ssl://host:port`

TLS certificate verification remains enabled.

Leave the worker name empty when connecting to pools that require wallet-only authorization.

In public mode, Custom connections are restricted to validated public IPv4 addresses and compatible hostnames. Private, loopback, link-local, and other special-purpose addresses are rejected.

Public Stratum ports must be between 1024 and 65535, with port 443 additionally permitted for TLS connections.

Resolved IP addresses are pinned for the mining session. Start a new session if the pool's IP address changes.

Public HTTP and WebSocket mining endpoints are not supported. Local mode retains Custom HTTP(S) pool endpoint support.

## Supported Platforms

| Platform | CPU Mining | GPU Mining |
| --- | --- | --- |
| Windows | WebAssembly | WebGPU |
| Linux | WebAssembly | WebGPU |
| macOS | WebAssembly | WebGPU |
| Android | WebAssembly | Device-dependent |
| iOS | WebAssembly | Device-dependent |

Actual compatibility and performance depend on browser capabilities, hardware, operating system, and driver support.

GPU mining requires a compatible WebGPU adapter and a secure context (HTTPS or localhost).

## Architecture

Numen Web Miner consists of three primary components:

### CPU Engine

Executes Proof of Scan mining computations using WebAssembly and CPU workers.

### GPU Engine

Accelerates Proof of Scan mining computations using WebGPU and adaptive workload scheduling.

### Mining Gateway

Provides communication between the browser and compatible mining pools.

All mining computations are performed on the user's device rather than on the gateway server.

## Build and Run Locally

### Requirements

- Node.js 22 or newer
- Rust stable
- WebAssembly compilation target
- wasm-pack
- A modern browser with WebAssembly support
- WebGPU support for GPU mining

### Clone the Repository

```bash
git clone https://github.com/numen-network/numen-web-miner.git
cd numen-web-miner
```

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

**http://localhost:8080**

GPU pipelines are compiled when mining starts and can be reused during the current page session.

Initial GPU preparation may take several minutes depending on the browser, hardware, and driver. The preparation panel displays compilation progress, elapsed time, and the current initialization stage.

Keep the browser tab open during preparation. Mining starts automatically once the engine is ready and the pool provides a mining job.

## Public Deployment

Numen Web Miner can be deployed on a public server using Nginx and systemd.

Example deployment configurations are available in the `deploy/` directory.

Recommended installation directory:

```text
/opt/numen-webminer
```

Build the WebAssembly assets before starting the gateway.

Run the gateway using an unprivileged service account and bind it to the loopback interface behind a reverse proxy.

Configure DNS and a trusted TLS certificate before enabling public access.

The supplied Nginx configuration is an HTTP reverse-proxy template and requires additional TLS configuration for production deployment.

### Environment Variables

| Variable | Description | Default |
| --- | --- | --- |
| `NUMEN_PUBLIC` | Enables restricted public deployment mode when set to `1` | Local mode |
| `NUMEN_ORIGIN` | Allowed public browser origin | `https://miner.numen-network.org` |
| `NUMEN_MAX_SESSIONS` | Maximum concurrent gateway sessions | `32` |
| `PORT` | Gateway listening port | `8080` |

The supplied systemd service example configures a session limit of 128.

For deployments using a non-default HTTPS port, configure `NUMEN_ORIGIN` with the complete public origin.

Preserve the original host and port in the reverse proxy:

```nginx
proxy_set_header Host $http_host;
```

Review security settings, firewall rules, reverse-proxy configuration, and resource limits before production deployment.

Production capacity should be established through load testing.

## Security and User Control

- Mining requires explicit user action.
- Mining computations run locally on the user's device.
- Public mode disables local hardware control APIs.
- Public Custom connections are restricted to validated public Stratum endpoints.
- TLS certificate verification remains enabled.
- GPU mining requires HTTPS or localhost.
- Users can start or stop mining at any time.

For public deployments, configure outbound firewall rules to block private, internal, and provider metadata networks.

Never expose local hardware control APIs or run the public gateway as root.

## Compatibility and Current Limitations

Numen Web Miner is under active development.

- WebGPU performance may differ from native CUDA and HIP mining engines.
- GPU availability depends on browser and driver support.
- Simultaneous multi-GPU mining is not currently implemented.
- GPU Load Target controls mining workload duty rather than measured hardware utilization.
- GPU temperature, power consumption, frequency, and manual clock controls are not exposed by the dashboard.
- Mobile browsers may suspend mining in background tabs.
- Full numerical parity with native CUDA and HIP engines has not yet been established across all devices.
- Canonical candidate replay remains enabled but cannot recover every missed candidate.
- Cross-platform GPU validation and public gateway load testing remain ongoing requirements.

For dedicated GPU mining and advanced hardware controls, consider Numen Desktop Miner or the native Numen Miner.

## Testing and Validation

Run the JavaScript regression test suite:

```bash
npm test
```

The test suite covers:

- Mining pool presets and fees
- Public Custom endpoint validation
- Simulated Stratum job and share exchange
- GPU batch adaptation
- Nonce continuity
- CPU worker scheduling

The repository also includes calculation probes, reference implementations, and validation utilities.

JavaScript tests do not replace real hardware testing, WebAssembly build verification, live pool acceptance testing, or network consensus validation.

## Numen Mining Ecosystem

Numen Network provides multiple mining solutions for different devices and use cases.

| Mining Software | Description |
| --- | --- |
| Numen Web Miner | Browser-based CPU and GPU mining |
| Numen Desktop Miner | Desktop mining with native CUDA and HIP acceleration |
| Numen Miner | Native command-line mining software |
| Numen Node | Full blockchain node |

### Repositories

- [Numen Web Miner](https://github.com/numen-network/numen-web-miner)
- [Numen Desktop Miner](https://github.com/numen-network/numen-desktop-miner)
- [Numen Network GitHub](https://github.com/numen-network)

## About Numen Network

Numen Network is a Layer 1 blockchain powered by Proof of Scan (PoScan), a consensus mechanism built around three-dimensional geometry and computational verification.

Numen aims to connect the physical and digital worlds through verifiable geometric identities.

Numen Web Miner is part of a broader open-source ecosystem designed to make participation in the network more accessible.

## Contributing

Contributions, bug reports, performance improvements, and compatibility testing are welcome.

Areas of development include:

- WebGPU performance optimization
- WebAssembly performance optimization
- Mining calculation accuracy
- Cross-platform compatibility
- Hardware detection
- Gateway scalability
- Security improvements
- User experience

Please use GitHub Issues and Pull Requests to report problems or contribute improvements.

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

Built for an open, decentralized, and accessible mining ecosystem.
