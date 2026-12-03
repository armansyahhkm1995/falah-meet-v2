"use client";

import * as React from "react";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  ArrowUpToLine,
  Circle,
  Code2,
  Diamond,
  Download,
  Eraser,
  FolderOpen,
  Hand,
  HelpCircle,
  Image as ImageIcon,
  Lock,
  LockOpen,
  Menu,
  Minus,
  Monitor,
  Moon,
  MousePointer2,
  Pencil,
  Search,
  Square,
  Sun,
  Trash2,
  Type,
  Zap,
  ImageDown,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  DEFAULT_STYLE,
  ElementType,
  FONT_FAMILIES,
  FONT_SIZES,
  SketchElement,
  SketchStyle,
  buildPaths,
  elementBounds,
  hitTest,
} from "./rough";

export type { SketchElement, SketchStyle };
export { DEFAULT_STYLE };

export type Tool = "hand" | "select" | "rect" | "diamond" | "ellipse" | "arrow" | "line" | "free" | "text" | "image" | "eraser";

/* --------------------------------- toolbar -------------------------------- */

const TOOLS: { id: Tool; label: string; icon: React.ReactNode; key: string }[] = [
  { id: "hand", label: "Hand (panning tool)", icon: <Hand />, key: "H" },
  { id: "select", label: "Selection", icon: <MousePointer2 />, key: "1" },
  { id: "rect", label: "Rectangle", icon: <Square />, key: "2" },
  { id: "diamond", label: "Diamond", icon: <Diamond />, key: "3" },
  { id: "ellipse", label: "Ellipse", icon: <Circle />, key: "4" },
  { id: "arrow", label: "Arrow", icon: <ArrowRight />, key: "5" },
  { id: "line", label: "Line", icon: <Minus />, key: "6" },
  { id: "free", label: "Draw", icon: <Pencil />, key: "7" },
  { id: "text", label: "Text", icon: <Type />, key: "8" },
  { id: "image", label: "Insert image", icon: <ImageIcon />, key: "9" },
  { id: "eraser", label: "Eraser", icon: <Eraser />, key: "0" },
];

interface ToolButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  shortcut?: string;
}

export function SketchToolButton({ active, shortcut, className, children, ...props }: ToolButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      data-slot="sketch-tool-button"
      className={cn(
        "relative flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-700 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/40 [&_svg]:size-4",
        active ? "bg-primary/15 text-primary" : "hover:bg-sky-50 hover:text-slate-900",
        className,
      )}
      {...props}
    >
      {children}
      {shortcut && <span className="absolute right-1 bottom-0.5 text-[9px] leading-none text-slate-400">{shortcut}</span>}
    </button>
  );
}

export function SketchToolbar({
  tool,
  onToolChange,
  locked,
  onLockedChange,
  className,
}: {
  tool: Tool;
  onToolChange: (tool: Tool) => void;
  locked: boolean;
  onLockedChange: (locked: boolean) => void;
  className?: string;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Drawing tools"
      className={cn(
        "no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-sky-100 bg-white/95 p-1.5 shadow-md shadow-sky-900/5 backdrop-blur",
        className,
      )}
    >
      <SketchToolButton
        title="Kunci alat setelah menggambar"
        aria-label="Keep the selected tool active after drawing"
        active={locked}
        onClick={() => onLockedChange(!locked)}
      >
        {locked ? <Lock /> : <LockOpen />}
      </SketchToolButton>
      <div className="mx-1 h-6 w-px bg-sky-100" />
      {TOOLS.map((t) => (
        <SketchToolButton
          key={t.id}
          title={`${t.label} — ${t.key}`}
          aria-label={t.label}
          active={tool === t.id}
          shortcut={t.id === "hand" ? undefined : t.key}
          onClick={() => onToolChange(t.id)}
        >
          {t.icon}
        </SketchToolButton>
      ))}
    </div>
  );
}

/* ---------------------------------- panel --------------------------------- */

export type PanelKind = "shape" | "text" | "arrow" | "line";

const STROKES = ["#fafafa", "#dc2626", "#16a34a", "#1d4ed8", "#f59e0b"];
const BACKGROUNDS = ["transparent", "#fecaca", "#bbf7d0", "#bfdbfe", "#fde68a"];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[11px] font-medium text-slate-500">{title}</div>
      {children}
    </div>
  );
}

function Swatches<T extends string>({
  colors,
  value,
  onChange,
  extra,
  label,
}: {
  colors: T[];
  value: string;
  onChange: (c: T | string) => void;
  extra: string;
  label: string;
}) {
  const swatch = (c: string, i: number) => (
    <button
      key={`${c}-${i}`}
      type="button"
      aria-label={`${label} ${c}`}
      aria-pressed={value === c}
      onClick={() => onChange(c)}
      className={cn(
        "size-6 cursor-pointer rounded-lg border transition-transform hover:scale-105",
        value === c ? "border-primary ring-2 ring-primary/30" : "border-transparent",
        c === "transparent" || c === "#fafafa" ? "border-slate-200 bg-white" : "",
      )}
      style={c === "transparent" || c === "#fafafa" ? undefined : { backgroundColor: c }}
    />
  );
  return (
    <div className="flex items-center gap-1">
      {colors.map(swatch)}
      <span className="mx-1 h-5 w-px bg-sky-100" />
      <button
        type="button"
        aria-label={`${label} ${extra}`}
        aria-pressed={value === extra}
        onClick={() => onChange(extra)}
        className={cn(
          "size-6 cursor-pointer rounded-lg border transition-transform hover:scale-105",
          value === extra ? "border-primary ring-2 ring-primary/30" : "border-slate-300",
        )}
        style={extra === "transparent" ? undefined : { backgroundColor: extra }}
      />
    </div>
  );
}

function Options<T extends string | number>({
  value,
  onChange,
  items,
  label,
}: {
  value: T;
  onChange: (v: T) => void;
  items: { value: T; icon: React.ReactNode; label: string }[];
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1.5">
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={String(item.value)}
            type="button"
            title={item.label}
            aria-label={item.label}
            aria-pressed={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "flex size-8 cursor-pointer items-center justify-center rounded-lg border text-xs transition-colors [&_svg]:size-3.5",
              active
                ? "border-primary/30 bg-primary/10 text-primary"
                : "border-slate-200 text-slate-700 hover:bg-sky-50",
            )}
          >
            {item.icon}
          </button>
        );
      })}
    </div>
  );
}

const bar = (h: number, dash?: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16">
    <line x1="2" y1="8" x2="14" y2="8" stroke="currentColor" strokeWidth={h} strokeDasharray={dash} strokeLinecap="round" />
  </svg>
);
const squiggle = (amp: number) => (
  <svg viewBox="0 0 20 16" width="20" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <path d={amp === 0 ? "M3 9 Q8 5 12 8 T17 7" : amp === 1 ? "M3 10 Q6 4 9 9 T15 8" : "M3 9 Q6 3 9 9 T14 6 L17 8 L12 10"} />
  </svg>
);
const arrowIcon = (type: string) => (
  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {type === "sharp" && <path d="M3 13 L13 3 M7 3 H13 V9" />}
    {type === "round" && <path d="M3 13 Q3 5 12 4 M9 1.5 L12.5 4 L9.5 7" />}
    {type === "elbow" && <path d="M3 13 V8 H12 V4 M9.5 6 L12 3.5 L14.5 6" />}
  </svg>
);

export function SketchPanel({
  kind,
  style,
  onChange,
  onLayer,
  className,
}: {
  kind: PanelKind;
  style: SketchStyle;
  onChange: (patch: Partial<SketchStyle>) => void;
  onLayer?: (action: "back" | "backward" | "forward" | "front") => void;
  className?: string;
}) {
  const layerBtn = (action: "back" | "backward" | "forward" | "front", icon: React.ReactNode, label: string) => ({
    value: action,
    icon,
    label,
  });
  return (
    <div
      data-slot="sketch-panel"
      className={cn(
        "flex w-[200px] flex-col gap-3 rounded-2xl border border-sky-100 bg-white/95 p-3 text-slate-900 shadow-lg shadow-sky-900/5 backdrop-blur",
        className,
      )}
    >
      <Section title="Garis">
        <Swatches colors={STROKES} value={style.stroke} onChange={(c) => onChange({ stroke: c })} extra="#0a0a0a" label="Stroke" />
      </Section>

      {kind === "shape" && (
        <Section title="Isi">
          <Swatches
            colors={BACKGROUNDS}
            value={style.background}
            onChange={(c) => onChange({ background: c })}
            extra="transparent"
            label="Background"
          />
        </Section>
      )}

      {kind === "text" && (
        <>
          <Section title="Font">
            <Options
              label="Font family"
              value={style.fontFamily}
              onChange={(v) => onChange({ fontFamily: v })}
              items={[
                { value: "hand", icon: <Pencil />, label: "Hand-drawn" },
                { value: "normal", icon: <span className="font-sans text-sm">A</span>, label: "Normal" },
                { value: "code", icon: <Code2 />, label: "Code" },
                { value: "serif", icon: <span className="font-serif text-sm">A</span>, label: "Serif" },
              ]}
            />
          </Section>
          <Section title="Ukuran">
            <Options
              label="Font size"
              value={style.fontSize}
              onChange={(v) => onChange({ fontSize: v })}
              items={(["S", "M", "L", "XL"] as const).map((s) => ({
                value: s,
                icon: <span className="text-xs font-medium">{s}</span>,
                label: s,
              }))}
            />
          </Section>
          <Section title="Rata teks">
            <Options
              label="Text align"
              value={style.textAlign}
              onChange={(v) => onChange({ textAlign: v })}
              items={(["left", "center", "right"] as const).map((a) => ({
                value: a,
                label: `Align ${a}`,
                icon: (
                  <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d={a === "left" ? "M2 4h10M2 8h7M2 12h10" : a === "center" ? "M3 4h10M5 8h6M3 12h10" : "M4 4h10M7 8h7M4 12h10"} />
                  </svg>
                ),
              }))}
            />
          </Section>
        </>
      )}

      {kind !== "text" && (
        <>
          <Section title="Ketebalan">
            <Options
              label="Stroke width"
              value={style.strokeWidth}
              onChange={(v) => onChange({ strokeWidth: v })}
              items={[
                { value: 1, icon: bar(1.2), label: "Thin" },
                { value: 2, icon: bar(2.4), label: "Bold" },
                { value: 4, icon: bar(4), label: "Extra bold" },
              ]}
            />
          </Section>
          <Section title="Gaya garis">
            <Options
              label="Stroke style"
              value={style.strokeStyle}
              onChange={(v) => onChange({ strokeStyle: v })}
              items={[
                { value: "solid", icon: bar(1.6), label: "Solid" },
                { value: "dashed", icon: bar(1.6, "3 3"), label: "Dashed" },
                { value: "dotted", icon: bar(1.6, "0.5 3"), label: "Dotted" },
              ]}
            />
          </Section>
          <Section title="Goresan">
            <Options
              label="Sloppiness"
              value={style.sloppiness}
              onChange={(v) => onChange({ sloppiness: v })}
              items={[
                { value: 0, icon: squiggle(0), label: "Architect" },
                { value: 1, icon: squiggle(1), label: "Artist" },
                { value: 2, icon: squiggle(2), label: "Cartoonist" },
              ]}
            />
          </Section>
        </>
      )}

      {kind === "shape" && (
        <Section title="Sudut">
          <Options
            label="Edges"
            value={style.edges}
            onChange={(v) => onChange({ edges: v })}
            items={[
              {
                value: "sharp",
                icon: (
                  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.5 1.5">
                    <path d="M2 2h12v12H2z" />
                  </svg>
                ),
                label: "Sharp",
              },
              {
                value: "round",
                icon: (
                  <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="1.5 1.5">
                    <rect x="2" y="2" width="12" height="12" rx="4" />
                  </svg>
                ),
                label: "Round",
              },
            ]}
          />
        </Section>
      )}

      {kind === "arrow" && (
        <>
          <Section title="Tipe panah">
            <Options
              label="Arrow type"
              value={style.arrowType}
              onChange={(v) => onChange({ arrowType: v })}
              items={(["sharp", "round", "elbow"] as const).map((a) => ({ value: a, icon: arrowIcon(a), label: a }))}
            />
          </Section>
          <Section title="Ujung panah">
            <Options
              label="Arrowheads"
              value={style.arrowhead}
              onChange={(v) => onChange({ arrowhead: v })}
              items={[
                { value: "none", icon: <span className="text-xs text-slate-400">x—</span>, label: "No arrowhead" },
                { value: "arrow", icon: <ArrowRight />, label: "Arrow" },
              ]}
            />
          </Section>
        </>
      )}

      <Section title="Opasitas">
        <input
          type="range"
          min={0}
          max={100}
          value={style.opacity}
          aria-label="Opacity"
          onChange={(e) => onChange({ opacity: Number(e.target.value) })}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-sky-100 accent-primary"
        />
      </Section>

      <Section title="Urutan">
        <div className="flex gap-1.5">
          {[
            layerBtn("back", <ArrowDownToLine />, "Send to back"),
            layerBtn("backward", <ArrowDown />, "Send backward"),
            layerBtn("forward", <ArrowUp />, "Bring forward"),
            layerBtn("front", <ArrowUpToLine />, "Bring to front"),
          ].map((b) => (
            <button
              key={b.value}
              type="button"
              title={b.label}
              aria-label={b.label}
              onClick={() => onLayer?.(b.value)}
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-sky-50 [&_svg]:size-3.5"
            >
              {b.icon}
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}

/* --------------------------------- menus ---------------------------------- */

const menuPanel =
  "flex flex-col rounded-2xl border border-sky-100 bg-white/95 p-2 text-xs text-slate-800 shadow-xl shadow-sky-900/10 backdrop-blur";

function MenuItem({
  icon,
  label,
  shortcut,
  onClick,
  active,
}: {
  icon?: React.ReactNode;
  label: string;
  shortcut?: string;
  onClick?: () => void;
  active?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors outline-none hover:bg-sky-50 focus-visible:bg-sky-50 [&_svg]:size-4 [&_svg]:shrink-0",
        active && "font-semibold text-primary",
      )}
    >
      {icon}
      <span className="flex-1 truncate">{label}</span>
      {shortcut && <span className="text-[11px] text-slate-400">{shortcut}</span>}
    </button>
  );
}

export type Theme = "light" | "dark" | "system";
export const CANVAS_BACKGROUNDS = ["#ffffff", "#f8f9fa", "#f5faff", "#fffce8", "#fdf8f6"];

export function SketchMainMenu({
  onOpen,
  onSave,
  onExport,
  onCommandPalette,
  onFind,
  onHelp,
  onReset,
  theme,
  onThemeChange,
  background,
  onBackgroundChange,
  className,
}: {
  onOpen?: () => void;
  onSave?: () => void;
  onExport?: () => void;
  onCommandPalette?: () => void;
  onFind?: () => void;
  onHelp?: () => void;
  onReset?: () => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  background: string;
  onBackgroundChange: (color: string) => void;
  className?: string;
}) {
  return (
    <div role="menu" data-slot="sketch-main-menu" className={cn(menuPanel, "w-[250px]", className)}>
      <MenuItem icon={<FolderOpen />} label="Buka file..." shortcut="Ctrl+O" onClick={onOpen} />
      <MenuItem icon={<Download />} label="Simpan JSON..." shortcut="Ctrl+S" onClick={onSave} />
      <MenuItem icon={<ImageDown />} label="Ekspor SVG..." shortcut="Ctrl+Shift+E" onClick={onExport} />
      <MenuItem icon={<Zap />} label="Command palette" shortcut="Ctrl+/" onClick={onCommandPalette} />
      <MenuItem icon={<Search />} label="Cari di kanvas" shortcut="Ctrl+F" onClick={onFind} />
      <MenuItem icon={<HelpCircle />} label="Pintasan keyboard" shortcut="?" onClick={onHelp} />
      <MenuItem icon={<Trash2 />} label="Bersihkan kanvas" onClick={onReset} />

      <div className="my-1.5 h-px bg-sky-100" />
      <div className="flex items-center justify-between px-2.5 py-1.5">
        <span className="font-medium text-slate-600">Tema</span>
        <div className="flex gap-1">
          {(
            [
              ["light", <Sun key="s" />],
              ["dark", <Moon key="m" />],
              ["system", <Monitor key="d" />],
            ] as [Theme, React.ReactNode][]
          ).map(([t, icon]) => (
            <button
              key={t}
              type="button"
              aria-label={`${t} theme`}
              aria-pressed={theme === t}
              onClick={() => onThemeChange(t)}
              className={cn(
                "flex size-7 cursor-pointer items-center justify-center rounded-lg [&_svg]:size-3.5",
                theme === t ? "bg-primary text-white" : "text-slate-600 hover:bg-sky-50",
              )}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>

      <div className="px-2.5 pt-2 pb-1 font-medium text-slate-600">Latar kanvas</div>
      <div className="flex items-center gap-1.5 px-2.5 pb-1.5">
        {CANVAS_BACKGROUNDS.map((c) => (
          <button
            key={c}
            type="button"
            aria-label={`Canvas background ${c}`}
            aria-pressed={background === c}
            onClick={() => onBackgroundChange(c)}
            className={cn(
              "size-6 cursor-pointer rounded-md border",
              background === c ? "border-primary ring-2 ring-primary/30" : "border-slate-200",
            )}
            style={{ backgroundColor: c }}
          />
        ))}
      </div>
    </div>
  );
}

/* --------------------------------- editor --------------------------------- */

let counter = 0;
const newId = () => `el-${Date.now().toString(36)}-${counter++}`;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

const panelKind = (type: ElementType | Tool): PanelKind | null =>
  type === "rect" || type === "diamond" || type === "ellipse"
    ? "shape"
    : type === "text"
      ? "text"
      : type === "arrow"
        ? "arrow"
        : type === "line" || type === "free"
          ? "line"
          : null;

export interface SketchProps {
  initialElements?: SketchElement[];
  className?: string;
  onChange?: (elements: SketchElement[]) => void;
  defaultTool?: Tool;
  fitInsets?: { top?: number; left?: number; right?: number; bottom?: number };
}

export function Sketch({
  initialElements = [],
  className,
  onChange,
  defaultTool = "select",
  fitInsets,
}: SketchProps) {
  const [elements, setElements] = React.useState<SketchElement[]>(initialElements);
  const [tool, setTool] = React.useState<Tool>(defaultTool);
  const [locked, setLocked] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [style, setStyle] = React.useState<SketchStyle>(DEFAULT_STYLE);
  const [pan, setPan] = React.useState({ x: 0, y: 0 });
  const [zoom, setZoom] = React.useState(1);
  const touched = React.useRef(false);
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);
  const [isStyleOpen, setIsStyleOpen] = React.useState(false);
  const [overlay, setOverlay] = React.useState<"palette" | "find" | "help" | null>(null);
  const [paletteQuery, setPaletteQuery] = React.useState("");
  const [findQuery, setFindQuery] = React.useState("");
  const [theme, setTheme] = React.useState<Theme>("light");
  const [background, setBackground] = React.useState("#ffffff");
  const [editing, setEditing] = React.useState<{ x: number; y: number; value: string } | null>(null);

  const svgRef = React.useRef<SVGSVGElement>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const openRef = React.useRef<HTMLInputElement>(null);
  const undoStack = React.useRef<SketchElement[][]>([]);
  const redoStack = React.useRef<SketchElement[][]>([]);
  const drag = React.useRef<null | {
    mode: "create" | "move" | "pan" | "erase";
    id?: string;
    startX: number;
    startY: number;
    orig?: SketchElement;
    panOrig?: { x: number; y: number };
  }>(null);

  const elementsRef = React.useRef(elements);
  const commit = (next: SketchElement[], recordHistory = true, notifyParent = true) => {
    if (recordHistory) {
      undoStack.current.push(elementsRef.current);
      redoStack.current = [];
    }
    elementsRef.current = next;
    setElements(next);
    if (notifyParent) onChange?.(next);
  };

  const undo = () => {
    const prev = undoStack.current.pop();
    if (!prev) return;
    redoStack.current.push(elementsRef.current);
    elementsRef.current = prev;
    setElements(prev);
    onChange?.(prev);
  };

  const redo = () => {
    const next = redoStack.current.pop();
    if (!next) return;
    undoStack.current.push(elementsRef.current);
    elementsRef.current = next;
    setElements(next);
    onChange?.(next);
  };

  const dark =
    theme === "dark" ||
    (theme === "system" && typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  const canvasBg = dark ? "#121212" : background;

  const cssScale = () => {
    const el = svgRef.current!;
    return el.clientWidth ? el.getBoundingClientRect().width / el.clientWidth : 1;
  };
  const point = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect();
    const k = cssScale();
    return { x: ((e.clientX - r.left) / k - pan.x) / zoom, y: ((e.clientY - r.top) / k - pan.y) / zoom };
  };

  const insetTop = fitInsets?.top ?? 0;
  const insetLeft = fitInsets?.left ?? 0;
  const insetRight = fitInsets?.right ?? 0;
  const insetBottom = fitInsets?.bottom ?? 0;

  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const fit = () => {
      if (touched.current || elementsRef.current.length === 0) return;
      const boxes = elementsRef.current.map(elementBounds);
      const minX = Math.min(...boxes.map((b) => b.x));
      const minY = Math.min(...boxes.map((b) => b.y));
      const maxX = Math.max(...boxes.map((b) => b.x + b.w));
      const maxY = Math.max(...boxes.map((b) => b.y + b.h));
      const topGap = 80 + insetTop;
      const leftGap = 16 + insetLeft;
      const rightGap = 16 + insetRight;
      const bottomGap = 16 + insetBottom;
      const availW = root.clientWidth - leftGap - rightGap;
      const availH = root.clientHeight - topGap - bottomGap;
      const z = Math.min(1, availW / (maxX - minX), availH / (maxY - minY));
      setZoom(z);
      setPan({ x: leftGap + (availW - (maxX - minX) * z) / 2 - minX * z, y: topGap + (availH - (maxY - minY) * z) / 2 - minY * z });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(root);
    return () => ro.disconnect();
  }, [insetBottom, insetLeft, insetRight, insetTop]);

  React.useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      touched.current = true;
      const r = svg.getBoundingClientRect();
      const k = r.width / svg.clientWidth || 1;
      const px = (e.clientX - r.left) / k;
      const py = (e.clientY - r.top) / k;
      setZoom((z) => {
        const next = Math.min(4, Math.max(0.2, z * Math.exp(-e.deltaY * 0.01)));
        setPan((p) => ({ x: px - ((px - p.x) / z) * next, y: py - ((py - p.y) / z) * next }));
        return next;
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);

  const selectedEl = elements.find((el) => el.id === selected) ?? null;
  const panel = selectedEl ? panelKind(selectedEl.type) : panelKind(tool);
  const panelStyle = selectedEl ?? style;

  const changeStyle = (patch: Partial<SketchStyle>) => {
    setStyle((s) => ({ ...s, ...patch }));
    if (selectedEl) commit(elementsRef.current.map((el) => (el.id === selectedEl.id ? { ...el, ...patch } : el)));
  };

  const layer = (action: "back" | "backward" | "forward" | "front") => {
    if (!selectedEl) return;
    const i = elementsRef.current.findIndex((el) => el.id === selectedEl.id);
    const list = elementsRef.current.filter((el) => el.id !== selectedEl.id);
    const to =
      action === "back"
        ? 0
        : action === "front"
          ? list.length
          : action === "backward"
            ? Math.max(0, i - 1)
            : Math.min(list.length, i + 1);
    list.splice(to, 0, selectedEl);
    commit(list);
  };

  const chooseTool = (next: Tool) => {
    setTool(next);
    setIsMenuOpen(false);
    if (next !== "select") setSelected(null);
    if (next === "image") fileRef.current?.click();
  };

  const download = (name: string, blob: Blob) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const handleSaveJson = () => {
    setIsMenuOpen(false);
    download("vmeet-whiteboard.excalidraw.json", new Blob([JSON.stringify({ elements: elementsRef.current }, null, 2)], { type: "application/json" }));
  };

  const handleExportSvg = () => {
    setIsMenuOpen(false);
    if (!svgRef.current) return;
    download("vmeet-whiteboard.svg", new Blob([new XMLSerializer().serializeToString(svgRef.current)], { type: "image/svg+xml" }));
  };

  const finishText = () => {
    if (editing && editing.value.trim()) {
      const el: SketchElement = {
        ...style,
        id: newId(),
        type: "text",
        x: editing.x,
        y: editing.y,
        w: 0,
        h: 0,
        text: editing.value,
        seed: newSeed(),
      };
      commit([...elementsRef.current, el]);
      setSelected(el.id);
    }
    setEditing(null);
    if (!locked) setTool("select");
  };

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    rootRef.current?.focus();
    touched.current = true;
    setIsMenuOpen(false);
    if (editing) return finishText();
    const p = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "hand") {
      drag.current = { mode: "pan", startX: e.clientX, startY: e.clientY, panOrig: pan };
    } else if (tool === "select") {
      const hit = [...elementsRef.current].reverse().find((el) => hitTest(el, p.x, p.y));
      setSelected(hit?.id ?? null);
      if (hit) drag.current = { mode: "move", id: hit.id, startX: p.x, startY: p.y, orig: hit };
    } else if (tool === "eraser") {
      drag.current = { mode: "erase", startX: p.x, startY: p.y };
      const hit = [...elementsRef.current].reverse().find((el) => hitTest(el, p.x, p.y, 3));
      if (hit) commit(elementsRef.current.filter((el) => el.id !== hit.id));
    } else if (tool === "text") {
      setEditing({ x: p.x, y: p.y, value: "" });
    } else if (tool !== "image") {
      const el: SketchElement = {
        ...style,
        id: newId(),
        type: tool as ElementType,
        x: p.x,
        y: p.y,
        w: 0,
        h: 0,
        seed: newSeed(),
        points: tool === "free" ? [[0, 0]] : undefined,
      };
      commit([...elementsRef.current, el], true, false);
      setSelected(el.id);
      drag.current = { mode: "create", id: el.id, startX: p.x, startY: p.y };
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    if (d.mode === "pan") {
      setPan({ x: d.panOrig!.x + (e.clientX - d.startX) / cssScale(), y: d.panOrig!.y + (e.clientY - d.startY) / cssScale() });
      return;
    }
    const p = point(e);
    if (d.mode === "erase") {
      const hit = [...elementsRef.current].reverse().find((el) => hitTest(el, p.x, p.y, 3));
      if (hit) commit(elementsRef.current.filter((el) => el.id !== hit.id));
    } else if (d.mode === "move") {
      commit(
        elementsRef.current.map((el) => (el.id === d.id ? { ...el, x: d.orig!.x + p.x - d.startX, y: d.orig!.y + p.y - d.startY } : el)),
        false,
        false,
      );
    } else if (d.mode === "create") {
      commit(
        elementsRef.current.map((el) => {
          if (el.id !== d.id) return el;
          if (el.type === "free") {
            const pts = el.points ?? [];
            const nextPt: [number, number] = [p.x - el.x, p.y - el.y];
            const prevPt = pts[pts.length - 1];
            if (prevPt && Math.hypot(nextPt[0] - prevPt[0], nextPt[1] - prevPt[1]) < 2) return el;
            return { ...el, points: [...pts, nextPt] };
          }
          return { ...el, w: p.x - d.startX, h: p.y - d.startY };
        }),
        false,
        false,
      );
    }
  };

  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.mode === "move") {
      onChange?.(elementsRef.current);
      return;
    }
    if (d?.mode !== "create") return;
    const el = elementsRef.current.find((x) => x.id === d.id);
    if (el && el.type !== "free" && Math.abs(el.w) < 4 && Math.abs(el.h) < 4) {
      commit(elementsRef.current.filter((x) => x.id !== el.id), false);
      setSelected(null);
    } else {
      onChange?.(elementsRef.current);
      if (!locked) setTool("select");
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const targetTag = (e.target as HTMLElement).tagName;
    if (editing || targetTag === "INPUT" || targetTag === "TEXTAREA") {
      if (e.key === "Escape") {
        setOverlay(null);
      }
      return;
    }

    const isMod = e.ctrlKey || e.metaKey;
    const lowerKey = e.key.toLowerCase();

    if (isMod && lowerKey === "o") {
      e.preventDefault();
      openRef.current?.click();
      return;
    }
    if (isMod && lowerKey === "s") {
      e.preventDefault();
      handleSaveJson();
      return;
    }
    if (isMod && e.shiftKey && lowerKey === "e") {
      e.preventDefault();
      handleExportSvg();
      return;
    }
    if (isMod && e.key === "/") {
      e.preventDefault();
      setPaletteQuery("");
      setOverlay((current) => (current === "palette" ? null : "palette"));
      return;
    }
    if (isMod && lowerKey === "f") {
      e.preventDefault();
      setFindQuery("");
      setOverlay((current) => (current === "find" ? null : "find"));
      return;
    }
    if (isMod && e.shiftKey && lowerKey === "z") {
      e.preventDefault();
      redo();
      return;
    }
    if (isMod && lowerKey === "z") {
      e.preventDefault();
      undo();
      return;
    }
    if (e.key === "?") {
      e.preventDefault();
      setOverlay((current) => (current === "help" ? null : "help"));
      return;
    }

    const byKey = TOOLS.find((t) => t.key.toLowerCase() === lowerKey);
    if (byKey && !isMod) {
      chooseTool(byKey.id);
      return;
    }
    if ((e.key === "Delete" || e.key === "Backspace") && selected) {
      commit(elementsRef.current.filter((el) => el.id !== selected));
      setSelected(null);
      return;
    }
    if (e.key === "Escape") {
      setSelected(null);
      setIsMenuOpen(false);
      setOverlay(null);
      setTool("select");
    }
  };

  const renderElement = (el: SketchElement) => {
    const common = { opacity: el.opacity / 100 };
    if (el.type === "text") {
      const size = FONT_SIZES[el.fontSize];
      const b = elementBounds(el);
      const anchor = el.textAlign === "left" ? "start" : el.textAlign === "center" ? "middle" : "end";
      const x = el.textAlign === "left" ? el.x : el.textAlign === "center" ? el.x + b.w / 2 : el.x + b.w;
      return (
        <text
          key={el.id}
          {...common}
          x={x}
          y={el.y + size}
          textAnchor={anchor}
          fontSize={size}
          fill={el.stroke}
          style={{ fontFamily: FONT_FAMILIES[el.fontFamily], whiteSpace: "pre" }}
        >
          {(el.text ?? "").split("\n").map((line, i) => (
            <tspan key={i} x={x} dy={i === 0 ? 0 : size * 1.25}>
              {line}
            </tspan>
          ))}
        </text>
      );
    }
    if (el.type === "image") {
      return <image key={el.id} {...common} href={el.src} x={el.x} y={el.y} width={Math.abs(el.w)} height={Math.abs(el.h)} />;
    }
    const paths = buildPaths(el);
    const dash =
      el.strokeStyle === "dashed"
        ? `${el.strokeWidth * 5} ${el.strokeWidth * 4}`
        : el.strokeStyle === "dotted"
          ? `1 ${el.strokeWidth * 3}`
          : undefined;
    const clipId = `clip-${el.id}`;
    return (
      <g key={el.id} {...common} fill="none" strokeLinecap="round" strokeLinejoin="round">
        {paths.clip && paths.fills.length > 0 && (
          <>
            <clipPath id={clipId}>
              <path d={paths.clip} />
            </clipPath>
            <g clipPath={`url(#${clipId})`} stroke={el.background} strokeWidth={1.3}>
              {paths.fills.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          </>
        )}
        <g stroke={el.stroke} strokeWidth={el.strokeWidth} strokeDasharray={dash}>
          {paths.strokes.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g stroke={el.stroke} strokeWidth={el.strokeWidth}>
          {paths.head.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </g>
    );
  };

  const sel = selectedEl ? elementBounds(selectedEl) : null;

  const commandActions = [
    ...TOOLS.map((t) => ({ id: t.id, label: `Alat: ${t.label}`, shortcut: t.key })),
    { id: "open", label: "Buka file JSON", shortcut: "Ctrl+O" },
    { id: "save", label: "Simpan sebagai JSON", shortcut: "Ctrl+S" },
    { id: "export", label: "Ekspor gambar SVG", shortcut: "Ctrl+Shift+E" },
    { id: "undo", label: "Urungkan (Undo)", shortcut: "Ctrl+Z" },
    { id: "redo", label: "Ulangi (Redo)", shortcut: "Ctrl+Shift+Z" },
    { id: "reset", label: "Bersihkan kanvas", shortcut: "" },
  ].filter((item) => item.label.toLowerCase().includes(paletteQuery.toLowerCase()));

  const runCommandAction = (id: string) => {
    if (id === "open") return openRef.current?.click();
    if (id === "save") return handleSaveJson();
    if (id === "export") return handleExportSvg();
    if (id === "undo") return undo();
    if (id === "redo") return redo();
    if (id === "reset") return commit([]);
    const matchedTool = TOOLS.find((t) => t.id === id);
    if (matchedTool) chooseTool(matchedTool.id);
  };

  const findMatches = findQuery.trim()
    ? elements.filter((el) => el.type === "text" && (el.text ?? "").toLowerCase().includes(findQuery.toLowerCase()))
    : [];

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      onKeyDown={onKeyDown}
      data-slot="sketch"
      className={cn("@container relative h-[560px] w-full overflow-hidden rounded-xl border border-sky-100 outline-none", dark && "dark", className)}
      style={{ backgroundColor: canvasBg }}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label="Drawing canvas"
        className={cn(
          "absolute inset-0 size-full touch-none",
          tool === "hand" ? "cursor-grab" : tool === "select" ? "cursor-default" : tool === "text" ? "cursor-text" : "cursor-crosshair",
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
      >
        <rect width="100%" height="100%" fill={canvasBg} />
        <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
          {elements.map(renderElement)}
          {sel && (
            <rect
              x={sel.x - 6}
              y={sel.y - 6}
              width={sel.w + 12}
              height={sel.h + 12}
              fill="none"
              stroke="#1f7ae0"
              strokeWidth={1.5}
              strokeDasharray="5 4"
              rx={4}
              pointerEvents="none"
            />
          )}
        </g>
      </svg>

      {editing && (
        <textarea
          autoFocus
          value={editing.value}
          onChange={(e) => setEditing({ ...editing, value: e.target.value })}
          onBlur={finishText}
          onKeyDown={(e) => e.key === "Escape" && finishText()}
          rows={1}
          className="absolute resize-none overflow-hidden border-0 bg-transparent p-0 outline-none"
          style={{
            left: editing.x * zoom + pan.x,
            top: editing.y * zoom + pan.y,
            width: 260,
            height: FONT_SIZES[style.fontSize] * 1.4 * zoom,
            color: style.stroke,
            fontSize: FONT_SIZES[style.fontSize] * zoom,
            fontFamily: FONT_FAMILIES[style.fontFamily],
          }}
        />
      )}

      {/* Menu button */}
      <div className="absolute top-3 left-3 z-10">
        <button
          type="button"
          aria-label="Main menu"
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((current) => !current)}
          className="flex size-11 cursor-pointer items-center justify-center rounded-2xl bg-(image:--falah-gradient) text-white shadow-(--falah-shadow) transition-opacity hover:opacity-95 [&_svg]:size-5"
        >
          <Menu />
        </button>
        {isMenuOpen && (
          <SketchMainMenu
            className="mt-2"
            onOpen={() => {
              setIsMenuOpen(false);
              openRef.current?.click();
            }}
            onSave={handleSaveJson}
            onExport={handleExportSvg}
            onCommandPalette={() => {
              setIsMenuOpen(false);
              setPaletteQuery("");
              setOverlay("palette");
            }}
            onFind={() => {
              setIsMenuOpen(false);
              setFindQuery("");
              setOverlay("find");
            }}
            onHelp={() => {
              setIsMenuOpen(false);
              setOverlay("help");
            }}
            onReset={() => {
              commit([]);
              setSelected(null);
              setIsMenuOpen(false);
            }}
            theme={theme}
            onThemeChange={setTheme}
            background={background}
            onBackgroundChange={setBackground}
          />
        )}
      </div>

      {/* Properties panel */}
      {/* Papan sempit (HP): panel gaya menutupi kanvas, jadi disembunyikan di balik tombol. */}
      {panel && !isMenuOpen && (
        <>
          <button
            type="button"
            aria-label="Gaya goresan"
            aria-expanded={isStyleOpen}
            onClick={() => setIsStyleOpen((current) => !current)}
            className="absolute top-[68px] left-3 z-10 flex size-11 cursor-pointer items-center justify-center rounded-2xl border border-sky-100 bg-white text-primary shadow-md @2xl:hidden [&_svg]:size-5"
          >
            <SlidersHorizontal />
          </button>
          <div className={cn("absolute top-[120px] left-3 z-10 max-h-[calc(100%-11rem)] overflow-y-auto rounded-2xl @2xl:top-[68px] @2xl:max-h-[calc(100%-5rem)]", !isStyleOpen && "hidden @2xl:block")}>
            <SketchPanel kind={panel} style={panelStyle} onChange={changeStyle} onLayer={layer} />
          </div>
        </>
      )}

      {/* Toolbar */}
      <div className="absolute top-3 right-3 left-[4.5rem] z-10 flex justify-center @2xl:right-auto @2xl:left-1/2 @2xl:max-w-[calc(100%-8rem)] @2xl:-translate-x-1/2">
        <SketchToolbar tool={tool} onToolChange={chooseTool} locked={locked} onLockedChange={setLocked} />
      </div>

      {elements.length === 0 && !editing && (
        <div className="pointer-events-none absolute inset-x-16 top-20 text-center text-xs text-slate-400">
          Pilih alat dan mulai menggambar di papan tulis
        </div>
      )}

      {/* Command Palette Overlay */}
      {overlay === "palette" && (
        <div className="absolute inset-0 z-30 flex items-start justify-center bg-slate-900/20 pt-20 backdrop-blur-[1px]" onClick={() => setOverlay(null)}>
          <div className="w-full max-w-sm rounded-2xl border border-sky-100 bg-white p-3 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 border-b border-sky-100 pb-2">
              <Search className="size-4 text-slate-400" />
              <input
                autoFocus
                placeholder="Cari perintah atau alat..."
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setOverlay(null);
                  if (e.key === "Enter" && commandActions[0]) {
                    runCommandAction(commandActions[0].id);
                    setOverlay(null);
                  }
                }}
                className="w-full bg-transparent text-sm outline-none"
              />
              <button type="button" aria-label="Tutup" onClick={() => setOverlay(null)} className="text-slate-400 hover:text-slate-600">
                <X className="size-4" />
              </button>
            </div>
            <div className="mt-2 flex max-h-60 flex-col gap-0.5 overflow-y-auto">
              {commandActions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    runCommandAction(item.id);
                    setOverlay(null);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-sky-50 hover:text-primary"
                >
                  <span>{item.label}</span>
                  {item.shortcut && <kbd className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">{item.shortcut}</kbd>}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Find on Canvas Bar */}
      {overlay === "find" && (
        <div className="absolute top-16 right-3 z-30 flex w-72 flex-col gap-2 rounded-2xl border border-sky-100 bg-white p-3 shadow-xl">
          <div className="flex items-center gap-2">
            <Search className="size-4 text-slate-400" />
            <input
              autoFocus
              placeholder="Cari teks di kanvas..."
              value={findQuery}
              onChange={(e) => setFindQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setOverlay(null)}
              className="w-full bg-transparent text-xs outline-none"
            />
            <button type="button" aria-label="Tutup pencarian" onClick={() => setOverlay(null)} className="text-slate-400 hover:text-slate-600">
              <X className="size-4" />
            </button>
          </div>
          {findQuery.trim() && (
            <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
              {findMatches.length === 0 ? (
                <p className="text-[11px] text-slate-400">Tidak ada teks yang cocok.</p>
              ) : (
                findMatches.map((match) => (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => {
                      setSelected(match.id);
                      setPan({ x: 200 - match.x * zoom, y: 200 - match.y * zoom });
                    }}
                    className="truncate rounded-lg px-2 py-1 text-left text-xs text-slate-700 hover:bg-sky-50 hover:text-primary"
                  >
                    {match.text}
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Shortcuts Help Overlay */}
      {overlay === "help" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-900/20 p-4 backdrop-blur-[1px]" onClick={() => setOverlay(null)}>
          <div className="w-full max-w-sm rounded-2xl border border-sky-100 bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Pintasan Keyboard Papan Tulis</h3>
              <button type="button" aria-label="Tutup bantuan" onClick={() => setOverlay(null)} className="text-slate-400 hover:text-slate-600">
                <X className="size-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-600">
              <span>H / 1–9 / 0</span><span className="text-right font-medium">Pilih alat</span>
              <span>Ctrl/Cmd + Z</span><span className="text-right font-medium">Undo</span>
              <span>Ctrl/Cmd + Shift + Z</span><span className="text-right font-medium">Redo</span>
              <span>Ctrl/Cmd + O</span><span className="text-right font-medium">Buka JSON</span>
              <span>Ctrl/Cmd + S</span><span className="text-right font-medium">Simpan JSON</span>
              <span>Ctrl/Cmd + Shift + E</span><span className="text-right font-medium">Ekspor SVG</span>
              <span>Ctrl/Cmd + /</span><span className="text-right font-medium">Command palette</span>
              <span>Ctrl/Cmd + F</span><span className="text-right font-medium">Cari teks</span>
              <span>Delete / Backspace</span><span className="text-right font-medium">Hapus elemen</span>
              <span>?</span><span className="text-right font-medium">Bantuan ini</span>
            </div>
          </div>
        </div>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          setTool("select");
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            const src = String(reader.result);
            const img = new window.Image();
            img.onload = () => {
              const scale = Math.min(1, 320 / img.width);
              const el: SketchElement = {
                ...style,
                id: newId(),
                type: "image",
                x: (160 - pan.x) / zoom,
                y: (160 - pan.y) / zoom,
                w: img.width * scale,
                h: img.height * scale,
                src,
                seed: newSeed(),
              };
              commit([...elements, el]);
              setSelected(el.id);
            };
            img.src = src;
          };
          reader.readAsDataURL(file);
        }}
      />
      <input
        ref={openRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const data = JSON.parse(await file.text());
            if (Array.isArray(data.elements)) commit(data.elements);
          } catch {
            /* not a drawing file */
          }
          setIsMenuOpen(false);
        }}
      />
    </div>
  );
}
