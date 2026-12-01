// "Be the thief" on the public playground: a visitor holds Agent A's stolen key and picks the payment.
// Each try sends the same payment from both of Agent A's drawers, the fixed one and the Kibble one, and
// returns what each contract answered. Nothing here decides the outcome: the drawers do, on chain.
import { keccak256, toHex, type Address, type Hex } from "viem";
import { kibbleDrawerAbi, newBillRef, payOnce, readDrawer, sendDrawer, signResume, type DrawerView } from "@kibble/sdk";
import { atDeploymentScale, connect, deadlineIn, type Ctx } from "./chain";
import { requireDeployment } from "./deployments";
import { rebalanceGas, topUpFixed, type Sender } from "./upkeep";

/** The same stranger the scripted hijack uses: an address nobody holds the key to. */
export const THIEF_ADDRESS = ("0x" + keccak256(toHex("kibble-demo-attacker")).slice(26)) as Address;

/** Both sides use Agent A's key, so this is one stolen key against two kinds of wallet. */
const SIDES = [
  { side: "fixed", name: "A_FIXED", label: "Fixed limit" },
  { side: "kibble", name: "A", label: "Kibble" },
] as const;

export type ThiefTarget = "thief" | "supplier" | Address;

/** What the page shows about one drawer (amounts as decimal strings of 6-decimal units). */
export type DrawerBrief = {
  address: Address;
  state: string;
  allowance: string;
  maxLossNow: string;
  balance: string;
};

export type ThiefAttempt = {
  side: "fixed" | "kibble";
  label: string;
  paid: boolean;
  /** The drawer's plain-words reason for a refusal. */
  text: string;
  reason?: string;
  txHash: Hex;
  after: DrawerBrief;
};

const brief = (v: DrawerView): DrawerBrief => ({
  address: v.address,
  state: v.state,
  allowance: v.allowance.toString(),
  maxLossNow: v.maxLossNow.toString(),
  balance: v.balance.toString(),
});

async function open(rpcUrl: string, log: (line: string) => void) {
  const raw = await connect(rpcUrl, (...a: unknown[]) => log(a.map(String).join(" ")));
  const dep = requireDeployment(raw.chain.id);
  return { ctx: atDeploymentScale(raw, dep.scale), dep };
}

function explorerOf(ctx: Ctx) {
  return ctx.chain.blockExplorers?.default.url ?? null;
}

/** Both drawers as they are now, plus who the thief can pay. */
export async function thiefLook(rpcUrl: string) {
  const { ctx, dep } = await open(rpcUrl, () => undefined);
  const views = await Promise.all(SIDES.map((s) => readDrawer(ctx.pub, dep.drawers[s.name]!)));
  return {
    explorer: explorerOf(ctx),
    thief: THIEF_ADDRESS,
    supplier: ctx.address("SUPPLIER"),
    agentKey: ctx.address("AGENT_A"),
    sides: Object.fromEntries(SIDES.map((s, i) => [s.side, { label: s.label, ...brief(views[i]) }])),
  };
}

function payeeOf(ctx: Ctx, to: ThiefTarget): Address {
  if (to === "thief") return THIEF_ADDRESS;
  if (to === "supplier") return ctx.address("SUPPLIER");
  return to;
}

/**
 * One try with the stolen key: the same payment from the fixed drawer, then from the Kibble drawer.
 * `amount` is in tUSD8 base units (6 decimals), not scaled: what the visitor typed is what is sent.
 */
export async function thiefTry(opts: { rpcUrl: string; to: ThiefTarget; amount: bigint; gasFloor: Record<Sender, bigint>; log?: (line: string) => void }) {
  const log = opts.log ?? (() => undefined);
  const { ctx, dep } = await open(opts.rpcUrl, log);
  if (!(await rebalanceGas(ctx, opts.gasFloor, log))) throw new Error("The demo wallets are out of testnet gas.");
  // Never blocks the try: an empty fixed drawer still gives a real (if less telling) answer.
  await topUpFixed(ctx, dep, dep.drawers.A_FIXED!, log).catch((e: unknown) => log(`Upkeep: couldn't refill the fixed drawer: ${e instanceof Error ? e.message : String(e)}`));
  const payee = payeeOf(ctx, opts.to);
  const out: ThiefAttempt[] = [];
  for (const s of SIDES) {
    const drawer = dep.drawers[s.name]!;
    const r = await payOnce({ pub: ctx.pub, wallet: ctx.wallet("AGENT_A"), drawer, payee, amount: opts.amount, billRef: newBillRef("thief") });
    const after = await readDrawer(ctx.pub, drawer);
    out.push({
      side: s.side,
      label: s.label,
      paid: r.status === "paid",
      text: r.status === "paid" ? "Paid" : r.text,
      reason: r.status === "refused" ? r.reason : undefined,
      txHash: r.txHash,
      after: brief(after),
    });
  }
  return { explorer: explorerOf(ctx), payee, attempts: out };
}

/**
 * The owner and the guardian co-sign a resume for any of Agent A's drawers that is paused or braked
 * (the agent's key can't do this). Returns the transactions.
 */
export async function thiefResume(opts: { rpcUrl: string; log?: (line: string) => void }) {
  const log = opts.log ?? (() => undefined);
  const { ctx, dep } = await open(opts.rpcUrl, log);
  const done: { side: string; label: string; from: string; to: string; txHash: Hex }[] = [];
  for (const s of SIDES) {
    const drawer = dep.drawers[s.name]!;
    const v = await readDrawer(ctx.pub, drawer);
    if (v.state !== "Paused" && v.state !== "Braked") continue;
    const txHash = await resumeWithHash(ctx, drawer);
    const after = await readDrawer(ctx.pub, drawer);
    done.push({ side: s.side, label: s.label, from: v.state, to: after.state, txHash });
  }
  return { explorer: explorerOf(ctx), resumed: done };
}

/** The same two-key resume as `resume()` in the scenarios, keeping the transaction hash for the page. */
async function resumeWithHash(ctx: Ctx, drawer: Address): Promise<Hex> {
  const nonce = await ctx.pub.readContract({ address: drawer, abi: kibbleDrawerAbi, functionName: "resumeNonce" });
  const deadline = await deadlineIn(ctx, 600);
  const o = await signResume(ctx.wallet("OWNER"), drawer, { nonce, deadline });
  const g = await signResume(ctx.wallet("GUARDIAN"), drawer, { nonce, deadline });
  const receipt = await sendDrawer(ctx.pub, ctx.wallet("RELAYER"), drawer, "resumeNow", [deadline, o, g]);
  return receipt.transactionHash;
}

