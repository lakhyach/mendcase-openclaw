# Mendcase

Mendcase is a local-first OpenClaw workflow that turns appliance service records into a traceable review packet. It is built for the DEV OpenClaw Challenge: Round 2, track **All I Want for Clawmas**.

The target problem is ordinary but messy: a household has a receipt, warranty card, device notes, and service intake record, and needs a concise request that preserves the evidence without claiming warranty coverage or sending anything automatically.

## What it does

- Opens one of three fictional appliance cases through a custom OpenClaw plugin.
- Reads the case's local records through a separate, scoped plugin tool. Evidence text is treated as untrusted input.
- Uses a local OpenClaw agent session to perform the case-opening and evidence-reading steps.
- Runs deterministic local checks for evidence coverage, date validity/order, model and serial support, contradictions, and instruction-like text.
- Stages a sourced service-request draft for a human to review. It never contacts a manufacturer, sends a message, or decides warranty eligibility.
- Shows tool calls, validation warnings, and the staged packet in a local browser dashboard.

The model does not get to mark the result safe by assertion. The local validator creates the packet and applies the final review state. Contradictions or instruction-like source content require human review.

## Demo

[Watch the fresh OpenClaw run walkthrough](https://github.com/lakhyach/mendcase-openclaw/releases/download/demo-v0.2.0/Mendcase-OpenClaw-Demo-v2.mp4). It is a time-compressed sequence of real before, active-review, and completed-review UI captures from one local run using fictional case records. The run stages a packet for human review; it does not submit a request or decide warranty coverage.

## Run locally

Requirements:

- Windows, macOS, or Linux
- Node.js 24.24.0 or newer (the project was verified with 24.24.0)
- OpenClaw 2026.12.18, installed by the pinned project dependency
- Ollama with `qwen3:8b` downloaded and available on `127.0.0.1:11434`

```sh
npm ci
ollama pull qwen3:8b
npm start
```

Open <http://127.0.0.1:4178>. The server binds to loopback only. Choose a synthetic case and select **Run evidence review**. The first run can take a minute while the local model responds.

To check the project:

```sh
npm test
npm run check
```

## OpenClaw integration

The plugin manifest is `plugins/mendcase/openclaw.plugin.json`; the plugin implementation is `plugins/mendcase/index.mjs`. The corresponding skill is `skills/mendcase/SKILL.md`. The app configures OpenClaw with the local Ollama endpoint, allows only the Mendcase plugin and its three tools, and checks the OpenClaw tool summary for the required case and evidence calls. The local validator then writes `output/staged/<case>-latest.json`.

This workflow uses two explicit OpenClaw `agent exec` tool turns followed by deterministic validation. It does not claim that the model authored or approved the final packet. The `output/` directory is ignored by git because each run creates local review artifacts.

## Demo data and safety boundary

All records in `data/cases/` are fictional and authored for this demo. Do not put real customer records into this prototype. The UI accepts only the three bundled case IDs; the server binds to loopback, and the plugin exposes no network or message-sending tool. No case data is sent to a hosted model. The local Ollama model may have its own local runtime logs; this app does not add a separate analytics or telemetry service.

Mendcase is a document-completeness workflow, not a warranty checker, legal service, repair diagnosis, or substitute for a service provider. `coverageDecision` is always `NOT_DETERMINED`. A human must review and send any request outside the app.

## Disclosure and credits

- **Model/provider:** Qwen3 8B through local Ollama; no hosted model API is used.
- **Agent/runtime:** OpenClaw 2026.12.18, installed from its pinned npm package.
- **Other runtime dependency:** TypeBox 1.4.3, used by the OpenClaw plugin schema.
- **Paid services:** none required for the documented local workflow.
- **Pre-existing work:** this project and its fixtures were created for this OpenClaw Challenge entry. No other project's source is incorporated.
- **AI assistance:** AI tools were used during development and are disclosed here.

## Known limitations

- Only three synthetic example cases are bundled; there is no customer upload or production data store.
- Evidence extraction is deliberately conservative and tailored to the demo fixture formats. It is not OCR or a general document parser.
- A Qwen 8B local model may vary in latency or tool-call behavior across machines. The app fails closed if the expected OpenClaw tool calls are not observed.
- This is a local prototype, not a hosted multi-user service. Keep Node, OpenClaw, Ollama, and model files up to date before running it.

## License

MIT. See `LICENSE`.
