import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "propose", type: "function", stateMutability: "nonpayable", inputs: [{ name: "partner", type: "address" }, { name: "terms", type: "string" }, { name: "category", type: "string" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "accept", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "dissolve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "id", type: "uint256" }], outputs: [] },
  { name: "getBond", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "proposer", type: "address" }, { name: "partner", type: "address" }, { name: "terms", type: "string" }, { name: "category", type: "string" }, { name: "status", type: "uint8" }, { name: "createdAt", type: "uint256" }, { name: "activatedAt", type: "uint256" }] },
  { name: "getMyBondIds", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "total", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#fb923c";
const STATUS = ["Pending", "Active", "Dissolved", "Broken"];
const STATUS_COLORS = ["#eab308", "#22c55e", "#64748b", "#ef4444"];
const CATEGORIES = ["Friendship", "Business", "Community", "Creative", "Support", "Other"];

function BondCard({ id, address, onRefetch }: { id: bigint; address: string; onRefetch: () => void }) {
  const { data: bond } = useReadContract({ address: ADDR, abi: ABI, functionName: "getBond", args: [id] });
  const { writeContract, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  useEffect(() => { if (isSuccess) onRefetch(); }, [isSuccess]);
  if (!bond) return null;
  const [proposer, partner, terms, category, status, createdAt, activatedAt] = bond as any;
  const isProposer = proposer.toLowerCase() === address.toLowerCase();
  const isPartner = partner.toLowerCase() === address.toLowerCase();
  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10, borderLeft: `3px solid ${STATUS_COLORS[status]}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ fontSize: 13, color: "#94a3b8" }}>Bond #{id.toString()} • <span style={{ color: "#fbbf24" }}>{category}</span></div>
        <span style={{ fontSize: 11, color: STATUS_COLORS[status], fontWeight: 600 }}>{STATUS[status]}</span>
      </div>
      <div style={{ fontSize: 13, color: "#e2e8f0", marginBottom: 8 }}>{terms}</div>
      <div style={{ display: "flex", gap: 12, fontSize: 12, color: "#64748b", marginBottom: 8 }}>
        <span>👤 {shortAddr(proposer)}{isProposer ? " (you)" : ""}</span>
        <span>🤝 {shortAddr(partner)}{isPartner ? " (you)" : ""}</span>
      </div>
      <div style={{ fontSize: 11, color: "#475569" }}>
        Proposed {formatDistanceToNow(Number(createdAt))}
        {activatedAt > 0 && ` • Active since ${formatDistanceToNow(Number(activatedAt))}`}
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
        {isPartner && status === 0 && (
          <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "accept", args: [id] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "6px 14px", background: "#22c55e", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            {isPending ? "..." : "Accept Bond"}
          </button>
        )}
        {(isProposer || isPartner) && (status === 0 || status === 1) && (
          <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "dissolve", args: [id] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "6px 14px", background: "#ef4444", color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 600 }}>
            {isPending ? "..." : "Dissolve"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"bonds" | "propose">("bonds");
  const [partner, setPartner] = useState("");
  const [terms, setTerms] = useState("");
  const [category, setCategory] = useState("Friendship");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: totalData } = useReadContract({ address: ADDR, abi: ABI, functionName: "total" });
  const { data: myIds, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyBondIds", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); setPartner(""); setTerms(""); setTab("bonds"); setTxHash(undefined); } }, [isSuccess]);

  function doPropose() {
    writeContract({ address: ADDR, abi: ABI, functionName: "propose", args: [partner as `0x${string}`, terms, category] }, { onSuccess: h => setTxHash(h) });
  }

  const ids = (myIds as bigint[]) ?? [];

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🤝 TrustBond</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{totalData?.toString() ?? "0"} bonds created</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["bonds", "propose"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "bonds" ? "My Bonds" : "Propose Bond"}
            </button>
          ))}
        </div>

        {tab === "bonds" && (
          <div>
            {!address ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>Connect wallet to see your bonds</div>
            ) : ids.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No bonds yet. Propose one to someone you trust!</div>
            ) : (
              ids.map(id => <BondCard key={id.toString()} id={id} address={address} onRefetch={refetch} />)
            )}
          </div>
        )}

        {tab === "propose" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Partner address</div>
                  <input value={partner} onChange={e => setPartner(e.target.value)} placeholder="0x... address" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => (
                      <button key={c} onClick={() => setCategory(c)} style={{ padding: "6px 12px", borderRadius: 20, border: "none", background: category === c ? ACCENT : "#334155", color: "#fff", cursor: "pointer", fontSize: 12 }}>{c}</button>
                    ))}
                  </div>
                </div>
                <div style={{ marginBottom: 16 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Terms of bond</div>
                  <textarea value={terms} onChange={e => setTerms(e.target.value)} placeholder="Describe what this bond means, what you commit to each other..." rows={4} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box" }} />
                </div>
                <button onClick={doPropose} disabled={!partner || !terms || isPending} style={{ width: "100%", padding: 12, background: partner && terms ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: partner && terms ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Proposing..." : isSuccess ? "✅ Proposed!" : "Propose Bond"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
