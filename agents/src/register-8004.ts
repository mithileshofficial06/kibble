// Register the demo agents in QDay's ERC-8004 identity registry on Aevum testnet.
//
//   RPC_URL=https://rpc-test.qday.info pnpm --filter @kibble/agents register-8004
//
// QDay's AgentIdentity contract (an ERC-721 behind an EIP-1967 proxy) mints an agent id to the
// caller with `register(string agentURI)`. The starter kit says the registry is still in internal
// testing, so this is an extra: each id points at a registration file that names the agent's
// Kibble drawer, whose TrackRecord events are the agent's earned history.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAbi, parseEventLogs, type Address, type Hex } from "viem";
import { connect } from "./chain";
import { loadDeployment } from "./deployments";

const REGISTRY = "0xF45E7f39Caba1d2055f613970575a7e7069636Be" as Address;
const APP = "https://kibble-two-pi.vercel.app";
const EXPLORER = "https://explorer-test.qday.info";
const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(here, "../../docs/runs/erc8004-44005.json");
const SMART = resolve(here, "../../docs/runs/smart-agent-44005.json");

const abi = parseAbi([
  "function register(string agentURI) returns (uint256 agentId)",
  "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)",
]);

type Entry = { name: string; drawer: Address; agentKey: Address; agentId: string; tx: Hex };

const ctx = await connect();
if (ctx.local) throw new Error("Set RPC_URL=https://rpc-test.qday.info (the registry is on Aevum testnet)");
const dep = loadDeployment(ctx.chain.id);
if (!dep) throw new Error("no deployments/44005.json");
if (!dep.drawers.A || !dep.drawers.B) throw new Error("deployments/44005.json has no drawers A and B");
const owner = ctx.wallet("OWNER");
const done: Entry[] = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : [];

const agents: { name: string; about: string; drawer: Address; agentKey: Address }[] = [
  {
    name: "Kibble Agent A",
    about: "Sells a summary service and buys the model call behind each sale. Spends only through its Kibble drawer: an earned limit that grows from cleared sales and brakes the agent by itself.",
    drawer: dep.drawers.A!,
    agentKey: ctx.address("AGENT_A"),
  },
  {
    name: "Kibble Agent B",
    about: "The losing-strategy demo agent: its Kibble drawer paused it on its own when its sales started losing money.",
    drawer: dep.drawers.B!,
    agentKey: ctx.address("AGENT_B"),
  },
];
if (existsSync(SMART)) {
  const s = JSON.parse(readFileSync(SMART, "utf8")) as { account: Address; drawer?: Address };
  if (s.drawer) {
    agents.push({
      name: "Kibble Agent A (smart account)",
      about: "An ERC-4337 smart account (Kernel v3.1) that pays through QDay's bundler, limited by its own Kibble drawer.",
      drawer: s.drawer,
      agentKey: s.account,
    });
  }
}

for (const a of agents) {
  if (done.some((d) => d.drawer.toLowerCase() === a.drawer.toLowerCase())) {
    ctx.log(`${a.name}: already registered.`);
    continue;
  }
  const card = {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: a.name,
    description: a.about,
    endpoints: [{ name: "web", endpoint: `${APP}/drawer/${a.drawer}` }],
    kibble: { chainId: ctx.chain.id, drawer: a.drawer, agentKey: a.agentKey, factory: dep.factory, history: "TrackRecord events of the drawer" },
  };
  const uri = `data:application/json;base64,${Buffer.from(JSON.stringify(card)).toString("base64")}`;
  const hash = await owner.writeContract({ address: REGISTRY, abi, functionName: "register", args: [uri], type: "legacy" });
  const r = await ctx.pub.waitForTransactionReceipt({ hash });
  if (r.status !== "success") throw new Error(`register reverted: ${hash}`);
  const minted = parseEventLogs({ abi, logs: r.logs, eventName: "Transfer" }).find(
    (l) => l.address.toLowerCase() === REGISTRY.toLowerCase(),
  );
  if (!minted) throw new Error(`no Transfer event in ${hash}`);
  const entry: Entry = { name: a.name, drawer: a.drawer, agentKey: a.agentKey, agentId: minted.args.tokenId.toString(), tx: hash };
  done.push(entry);
  writeFileSync(OUT, JSON.stringify(done, null, 2) + "\n");
  ctx.log(`${a.name}: ERC-8004 agent #${entry.agentId}. ${EXPLORER}/token/${REGISTRY}/instance/${entry.agentId} (tx ${EXPLORER}/tx/${hash})`);
}
