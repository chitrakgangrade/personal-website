// Which posts this reader has stamped. Lives in their browser and nowhere
// else. Storage can be blocked, or hold rubbish, so trust nothing in it.

export interface Receipt {
  on: string; // ISO date
  tilt: number; // degrees; nobody presses a seal perfectly straight
}

const KEY = "received";
let memory: Record<string, Receipt> | null = null;

function read(): Record<string, Receipt> {
  const receipts: Record<string, Receipt> = {};
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (stored && typeof stored === "object" && !Array.isArray(stored)) {
      for (const [id, value] of Object.entries(stored as Record<string, Partial<Receipt> | null>)) {
        if (!value || Number.isNaN(Date.parse(value.on ?? ""))) continue;
        receipts[id] = { on: value.on!, tilt: Number(value.tilt) || 6 };
      }
    }
  } catch {}
  return receipts;
}

export function getReceipts(fresh = false): Record<string, Receipt> {
  if (!memory || fresh) memory = read();
  return memory;
}

export function saveReceipt(id: string, receipt: Receipt | null): void {
  const receipts = getReceipts();
  if (receipt) receipts[id] = receipt;
  else delete receipts[id];
  try {
    localStorage.setItem(KEY, JSON.stringify(receipts));
  } catch {}
}

/** Run now, and again whenever the page comes back from the Back button. */
export function onShow(run: (returning: boolean) => void): void {
  run(false);
  addEventListener("pageshow", (event) => event.persisted && run(true));
}
