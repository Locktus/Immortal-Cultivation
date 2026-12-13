import { useState, type PointerEvent as ReactPointerEvent } from "react";
import type { SheetEquipmentSlot, SheetInventoryItem } from "./sheetModel";

const BACKPACK = "backpack";

// Where a slot sits around the figure, guessed from its name. [column, row]
const POSITIONS: Array<[RegExp, number, number]> = [
  [/head|helm/i, 2, 1], [/additional|second/i, 3, 3], [/accessory|ring|neck/i, 1, 1],
  [/main/i, 1, 2], [/off/i, 3, 2], [/body|chest|armou?r|robe/i, 2, 2],
  [/hands|glove/i, 1, 3], [/feet|foot|boot/i, 2, 3]
];

interface Props {
  slots: SheetEquipmentSlot[];
  items: SheetInventoryItem[];
  backpack: SheetInventoryItem[];
  canEquip: (item: SheetInventoryItem, slot: SheetEquipmentSlot) => boolean;
  onMove: (itemId: string, fromSlotId: string | undefined, toSlotId: string | undefined) => void;
}

interface Held { itemId: string; from?: string; }

export function EquipmentBoard({ slots, items, backpack, canEquip, onMove }: Props) {
  const [held, setHeld] = useState<Held | null>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const [message, setMessage] = useState("");
  const heldItem = items.find((it) => it.id === held?.itemId);

  function place(what: Held, target: string) {
    setHeld(null);
    const item = items.find((it) => it.id === what.itemId);
    if (!item) return;
    if (target === BACKPACK) {
      if (what.from) onMove(item.id, what.from, undefined);
      setMessage("");
      return;
    }
    const slot = slots.find((s) => s.id === target);
    if (!slot) return;
    if (!canEquip(item, slot)) { setMessage(`${item.name} can’t go in ${slot.name}.`); return; }
    setMessage("");
    onMove(item.id, what.from, slot.id);
  }

  function startDrag(e: ReactPointerEvent, what: Held) {
    if (e.button !== 0) return;
    e.preventDefault();
    const { clientX, clientY } = e;
    let dragging = false;
    const move = (ev: PointerEvent) => {
      if (!dragging && Math.hypot(ev.clientX - clientX, ev.clientY - clientY) < 6) return;
      dragging = true;
      setHeld(what);
      setPointer({ x: ev.clientX, y: ev.clientY });
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      setPointer(null);
      if (ev.type === "pointercancel") { setHeld(null); return; }
      if (!dragging) { tap(what); return; }
      const target = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-drop]")?.dataset.drop;
      if (target) place(what, target); else setHeld(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }

  // Tap (or keyboard) alternative to dragging: pick an item up, then choose where it goes.
  function tap(what: Held) {
    if (held && held.itemId !== what.itemId) { place(held, what.from ?? BACKPACK); return; }
    setHeld(held ? null : what);
  }

  function tile(item: SheetInventoryItem, from?: string) {
    return (
      <button
        type="button"
        key={item.id}
        className={`board-item${held?.itemId === item.id ? " is-held" : ""}`}
        onPointerDown={(e) => startDrag(e, { itemId: item.id, from })}
        onClick={(e) => { e.stopPropagation(); if (e.detail === 0) tap({ itemId: item.id, from }); }}
      >
        {item.name}{item.quantity !== 1 && <small> ×{item.quantity}</small>}
      </button>
    );
  }

  return (
    <div className="board">
      <div className="board-doll">
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="15" r="11" /><path d="M36 29h28l13 34-7 3-10-23v23l5 31H54l-4-26-4 26H35l5-31V43L30 66l-7-3z" /></svg>
        {slots.map((slot) => {
          const position = POSITIONS.find(([pattern]) => pattern.test(slot.name));
          const fits = heldItem ? canEquip(heldItem, slot) : false;
          const occupants = items.filter((it) => it.equippedSlotIds.includes(slot.id));
          return (
            <div
              key={slot.id}
              data-drop={slot.id}
              className={`board-slot${fits ? " can-drop" : ""}`}
              style={position && { gridColumn: position[1], gridRow: position[2] }}
              onClick={() => held && place(held, slot.id)}
            >
              <span>{slot.name}</span>
              {occupants.map((it) => tile(it, slot.id))}
              {held && fits && <button type="button" onClick={(e) => { e.stopPropagation(); place(held, slot.id); }}>Put here</button>}
            </div>
          );
        })}
      </div>
      <div className="board-pack" data-drop={BACKPACK} onClick={() => held && place(held, BACKPACK)}>
        <span>Backpack</span>
        <div>{backpack.map((it) => tile(it))}</div>
        {held?.from && <button type="button" onClick={(e) => { e.stopPropagation(); place(held, BACKPACK); }}>Unequip to backpack</button>}
      </div>
      <p role="status" className="rules-note">{message || "Drag an item onto a slot, or tap the item and then the slot."}</p>
      {pointer && heldItem && <div className="board-ghost" style={{ left: pointer.x, top: pointer.y }}>{heldItem.name}</div>}
    </div>
  );
}
