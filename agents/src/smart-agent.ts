// Kibble with an ERC-4337 smart account as the agent, sending through QDay's public bundler.
//
//   RPC_URL=https://rpc-test.qday.info pnpm --filter @kibble/agents smart-agent [--dry]
//
// The drawer needs no change: it checks only that msg.sender is its agent, and here the agent is a
// Kernel v3.1 smart account (signer: Agent A's key). Every payment is a UserOperation through
// https://bundler.qday.info (EntryPoint v0.7). Kibble answers a refusal with `false` and a
// `Refused` event instead of a revert, so a stolen key's attempt is not dropped in the bundler's
// simulation: it lands on chain, where the strike it earns persists.
//
// Aevum details handled here: ZeroDev's meta-factory isn't deployed and the Kernel factory isn't
// staked, so the owner deploys the account with a plain call to the factory first; there's no
// tUSD8 paymaster, so the account holds a little tQDAY for its own gas.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { encodeFunctionData, erc20Abi, formatEther, parseEther, type Address, type Hex } from "viem";
import { createBundlerClient, entryPoint07Address } from "viem/account-abstraction";
import { privateKeyToAccount } from "viem/accounts";
import { toKernelSmartAccount } from "permissionless/accounts";
import { billRef, createDrawer, decodeDrawerLogs, fundDrawer, kibbleDrawerAbi, readDrawer, REASONS, REASON_TEXT, sendDrawer } from "@kibble/sdk";
import { connect } from "./chain";
import { loadDeployment } from "./deployments";

const BUNDLER_URL = process.env.BUNDLER_URL?.trim() || "https://bundler.qday.info";
const EXPLORER = "https://explorer-test.qday.info";
const here = dirname(fileURLToPath(import.meta.url));
const STATE_FILE = resolve(here, "../../docs/runs/smart-agent-44005.json");
const dry = process.argv.includes("--dry");

type Saved = { account: Address; drawer?: Address; txs: { step: string; tx: Hex; userOp?: Hex }[] };

const ctx = await connect();
if (ctx.local) throw new Error("This run needs Aevum testnet (QDay's bundler): set RPC_URL=https://rpc-test.qday.info");
const dep = loadDeployment(ctx.chain.id);
if (!dep) throw new Error("no deployments/44005.json");
const pub = ctx.pub;
const owner = ctx.wallet("OWNER");
const tx = (h: Hex) => `${EXPLORER}/tx/${h}`;
const t = (v: bigint) => ctx.f(v);

const saved: Saved = existsSync(STATE_FILE)
  ? JSON.parse(readFileSync(STATE_FILE, "utf8"))
  : { account: "0x0000000000000000000000000000000000000000", txs: [] };
const save = () => {
  mkdirSync(dirname(STATE_FILE), { recursive: true });
  writeFileSync(STATE_FILE, JSON.stringify(saved, null, 2) + "\n");
};

// 1. The agent: a Kernel v3.1 smart account whose signer is Agent A's key.
const signerKey = process.env.AGENT_A_PRIVATE_KEY!.trim();
const signer = privateKeyToAccount((signerKey.startsWith("0x") ? signerKey : `0x${signerKey}`) as Hex);
const account = await toKernelSmartAccount({
  client: pub,
  entryPoint: { address: entryPoint07Address, version: "0.7" },
  owners: [signer],
  version: "0.3.1",
  index: 0n,
  useMetaFactory: false,
});
ctx.log(`Agent: ERC-4337 smart account (Kernel v3.1) ${account.address}, signer ${signer.address} (Agent A's key)`);
ctx.log(`Bundler: ${BUNDLER_URL}, EntryPoint v0.7 ${entryPoint07Address}`);
saved.account = account.address;

// The drawer's settings: a weekly loss of 0.3 tUSD8 gives a starting limit of 0.03.
const maxWeeklyLoss = 300_000n;
const supplier = ctx.address("SUPPLIER");
const thief = "0x000000000000000000000000000000000000dEaD" as Address;

if (dry) {
  ctx.log("--dry: nothing sent.");
  process.exit(0);
}

const bundler = createBundlerClient({
  account,
  client: pub,
  transport: (await import("viem")).http(BUNDLER_URL),
  userOperation: {
    // Aevum charges about 1 gwei; pay double so a busy block doesn't strand the operation.
    estimateFeesPerGas: async () => {
      const gp = await pub.getGasPrice();
      return { maxFeePerGas: gp * 2n, maxPriorityFeePerGas: gp };
    },
  },
});

// 2. Deploy the account with a plain call (the factory isn't staked, so a bundler won't deploy it).
if (!(await account.isDeployed())) {
  const { factory, factoryData } = await account.getFactoryArgs();
  const h = await owner.sendTransaction({ to: factory!, data: factoryData!, type: "legacy" });
  await pub.waitForTransactionReceipt({ hash: h });
  saved.txs.push({ step: "Owner deploys the agent's smart account (Kernel v3.1 factory)", tx: h });
  save();
  ctx.log(`Deployed the smart account: ${tx(h)}`);
}

// 3. Gas for the account (no tUSD8 paymaster on Aevum).
const gasBal = await pub.getBalance({ address: account.address });
if (gasBal < parseEther("0.005")) {
  const h = await owner.sendTransaction({ to: account.address, value: parseEther("0.02"), type: "legacy" });
  await pub.waitForTransactionReceipt({ hash: h });
  saved.txs.push({ step: "Owner sends the smart account 0.02 tQDAY for gas", tx: h });
  save();
  ctx.log(`Sent 0.02 tQDAY for gas: ${tx(h)}`);
} else ctx.log(`The account has ${formatEther(gasBal)} tQDAY for gas.`);

// 4. A drawer whose agent is the smart account, and its first allowance.
if (!saved.drawer) {
  const drawer = await createDrawer(pub, owner, dep.factory, {
    label: "Agent A, smart account (ERC-4337)",
    agent: account.address,
    guardian: ctx.address("GUARDIAN"),
    maxWeeklyLoss,
    suppliers: [{ payee: supplier, perPayment: 10_000n, perWindow: 30_000n }],
    timing: "fast",
  });
  saved.drawer = drawer;
  save();
  ctx.log(`Created the drawer ${drawer} with the smart account as its agent.`);
}
const drawer = saved.drawer!;
let view = await readDrawer(pub, drawer);
if (view.allowance === 0n && view.lifetimeSpend === 0n) {
  await fundDrawer(pub, owner, drawer, view.limitT);
  view = await readDrawer(pub, drawer);
  ctx.log(`Funded the allowance: ${t(view.allowance)} tUSD8.`);
}
ctx.log(`Drawer ${view.state}: allowance ${t(view.allowance)}, limit T ${t(view.limitT)}, stranger budget ${t(view.unknownRemaining)}, most a stolen key could take now ${t(view.maxLossNow)} tUSD8.`);

// 5. Payments as UserOperations. Kibble asks for a 2x gas margin (a call can close a window).
// The public RPC can lag a block behind the bundler, so the nonce is tracked here as well.
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let nextNonce: bigint | undefined;
async function pay(step: string, payee: Address, amount: bigint, bill: string | Hex) {
  const calls = [
    {
      to: drawer,
      data: encodeFunctionData({ abi: kibbleDrawerAbi, functionName: "pay", args: [payee, amount, billRef(bill)] }),
    },
  ];
  let userOp: Hex | undefined;
  let nonce = 0n;
  for (let attempt = 1; !userOp; attempt++) {
    const onChain = await account.getNonce();
    nonce = nextNonce !== undefined && onChain < nextNonce ? nextNonce : onChain;
    try {
      const est = await bundler.estimateUserOperationGas({ calls, nonce });
      userOp = await bundler.sendUserOperation({
        calls,
        nonce,
        callGasLimit: est.callGasLimit * 2n,
        verificationGasLimit: (est.verificationGasLimit * 3n) / 2n,
        preVerificationGas: est.preVerificationGas,
      });
    } catch (e) {
      if (attempt >= 8 || !String(e).includes("AA25")) throw e;
      await sleep(3_000); // the bundler or the RPC hasn't seen the last operation yet
    }
  }
  const r = await bundler.waitForUserOperationReceipt({ hash: userOp, timeout: 180_000 });
  if (!r.success) throw new Error(`UserOperation ${userOp} failed in ${r.receipt.transactionHash}`);
  nextNonce = nonce + 1n;
  let answer = "no Paid or Refused event";
  for (const log of decodeDrawerLogs(r.receipt, drawer)) {
    if (log.eventName === "Paid") answer = `Paid ${t(amount)} tUSD8`;
    if (log.eventName === "Refused") answer = REASON_TEXT[REASONS[log.args.reason] ?? "None"];
  }
  const after = await readDrawer(pub, drawer);
  saved.txs.push({ step: `${step}: ${answer}`, tx: r.receipt.transactionHash, userOp });
  save();
  ctx.log(`${step}: ${answer}. Drawer ${after.state}, strikes ${after.strikes}. ${tx(r.receipt.transactionHash)}`);
  return after;
}

const stamp = Date.now();
// A sale first: Kibble lets an agent spend only against value, so a new drawer with no sales can
// buy almost nothing (the first run of this script showed that: the purchase was refused).
const buyer = ctx.wallet("BUYER");
const price = 20_000n;
const sale = billRef(`sa-sale-${stamp}`);
const approved = await pub.readContract({ address: dep.token, abi: erc20Abi, functionName: "allowance", args: [buyer.account.address, drawer] });
if (approved < price) {
  const h = await buyer.writeContract({ address: dep.token, abi: erc20Abi, functionName: "approve", args: [drawer, price], type: "legacy" });
  await pub.waitForTransactionReceipt({ hash: h });
}
const bought = await sendDrawer(pub, buyer, drawer, "buy", [sale, price]);
saved.txs.push({ step: `A customer buys from the agent for ${t(price)} tUSD8`, tx: bought.transactionHash });
save();
ctx.log(`A customer buys from the agent for ${t(price)} tUSD8: ${tx(bought.transactionHash)}`);
await pay("The agent buys its input from the approved supplier for that sale (UserOperation)", supplier, 5_000n, sale);
const acked = await sendDrawer(pub, buyer, drawer, "ackDelivery", [sale]);
saved.txs.push({ step: "The customer confirms delivery: the sale clears as earned value", tx: acked.transactionHash });
save();
ctx.log(`The customer confirms delivery, so the sale clears as earned value: ${tx(acked.transactionHash)}`);

view = await readDrawer(pub, drawer);
ctx.log("A thief now holds the agent's key and signs UserOperations of its own:");
await pay("Thief pays itself the whole allowance", thief, view.allowance, `sa-thief-${stamp}`);
let last = view;
for (let i = 1; i <= 4; i++) {
  last = await pay(`Thief buys from the approved supplier, try ${i}`, supplier, 10_000n, `sa-thief-sup-${stamp}-${i}`);
  if (last.state === "Paused" || last.state === "Revoked") break;
}
const end = await readDrawer(pub, drawer);
ctx.log(`End: drawer ${end.state}, strikes ${end.strikes}, spent ${t(end.lifetimeSpend)}, most a stolen key could take now ${t(end.maxLossNow)} tUSD8.`);
ctx.log("Saved the addresses and transactions to docs/runs/smart-agent-44005.json.");
