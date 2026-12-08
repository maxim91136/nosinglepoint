"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Instances, Instance, OrbitControls, Sparkles, Line, Html } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { QuadraticBezierCurve3, Vector3, IcosahedronGeometry, CanvasTexture } from "three";
import type { Object3D, PerspectiveCamera } from "three";
import { COLOR_BITCOIN, COLOR_TOR, COLOR_LINK, COLOR_LIGHTNING, COLOR_NOSTR } from "./colors";
import type { NetworkData, NetworkNode, SceneLink } from "./networkData";
import { fmtInt, fmtDec, useLang, type Lang } from "./lang";

/** The four networks drawn in the scene, laid out as a 2 x 2 square seen from the front. */
type Net = "bitcoin" | "tor" | "lightning" | "nostr";
const NETS: Net[] = ["bitcoin", "tor", "lightning", "nostr"];

const NET_META: Record<Net, { name: string; color: string; unit: string; salt: number }> = {
  bitcoin: { name: "Bitcoin", color: COLOR_BITCOIN, unit: "nodes", salt: 1 },
  tor: { name: "Tor", color: COLOR_TOR, unit: "relays", salt: 2 },
  lightning: { name: "Lightning", color: COLOR_LIGHTNING, unit: "nodes", salt: 3 },
  nostr: { name: "Nostr", color: COLOR_NOSTR, unit: "relays", salt: 4 },
};

/** What a provider contributes to a network's cluster (Lightning: channel capacity in BTC). */
function weightIn(n: NetworkNode, net: Net): number {
  switch (net) {
    case "bitcoin":
      return n.bitcoinCount;
    case "tor":
      return n.torCount;
    case "lightning":
      return (n.lightningCapacity ?? 0) / 1e8;
    case "nostr":
      return n.nostrRelays ?? 0;
  }
}

const GROUND_Y = -2.9;

/** True for small screens or touch-primary devices — drives quality and interaction defaults. */
function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const check = () => {
      setIsMobile(window.innerWidth < 768 || window.matchMedia("(pointer: coarse)").matches);
    };
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);
  return isMobile;
}

/**
 * Keeps both clusters in frame as the viewport's aspect ratio changes.
 * A PerspectiveCamera's fov is vertical, so on a narrow/portrait phone
 * screen the effective horizontal field of view shrinks even though the
 * two clusters' horizontal separation (CLUSTER_OFFSET) doesn't — without
 * this, portrait viewports would crop one or both clusters out of frame.
 * Mutates the active camera imperatively so it doesn't touch the Canvas's
 * own `camera` prop (see the stable-Canvas-props note near Scene below).
 */
// Half-width (world units) of the content that must stay in frame — the
// cluster centres plus the largest radius, with a little breathing room.
const FRAME_HALF_WIDTH = 4.3 + 2.3 + 0.4; // CLUSTER_X + BASE_RADIUS + margin
// Constant camera tilt below horizontal, independent of aspect ratio, so
// portrait and landscape frame the scene from the same angle — only the
// distance and fov change to fit the width. Steeper than for two clusters,
// so the front row does not hide the back row.
const CAMERA_PITCH_DEG = 38;

function ResponsiveCamera() {
  const { camera, size } = useThree();

  useEffect(() => {
    const persp = camera as PerspectiveCamera;
    const aspect = size.width / size.height;
    const fov = aspect < 0.9 ? 62 : 48;

    const vFovRad = (fov * Math.PI) / 180;
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);
    const distance = (FRAME_HALF_WIDTH / Math.tan(hFovRad / 2)) * 1.06;

    const pitchRad = (CAMERA_PITCH_DEG * Math.PI) / 180;
    const elevation = distance * Math.sin(pitchRad);
    const horizontal = distance * Math.cos(pitchRad);

    persp.fov = fov;
    persp.position.set(0, elevation, horizontal);
    // Without OrbitControls (phones, before "Rotate and zoom") nothing else
    // aims the camera, so point it at the middle of the four clusters.
    persp.lookAt(0, 0, 0);
    persp.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

interface SelectedNode {
  side: Net;
  node: NetworkNode;
}

type SelectHandler = (node: SelectedNode | null) => void;

const BASE_RADIUS = 2.3;
const MIN_RADIUS_RATIO = 0.36;
const CLUSTER_X = 4.3;
const CLUSTER_Z = 3.6;

/** Back row: Bitcoin and Tor; front row: Lightning and Nostr (smaller, so they hide less). */
const CENTER: Record<Net, [number, number]> = {
  bitcoin: [-CLUSTER_X, -CLUSTER_Z],
  tor: [CLUSTER_X, -CLUSTER_Z],
  lightning: [-CLUSTER_X, CLUSTER_Z],
  nostr: [CLUSTER_X, CLUSTER_Z],
};

type ClusterRadii = Record<Net, number>;

/** Visible size per network: computers with a known hosting provider. */
function visibleCount(data: NetworkData, net: Net): number {
  switch (net) {
    case "bitcoin":
      return data.bitcoin.resolved_count ?? data.bitcoin.node_count;
    case "tor":
      return data.tor.relay_count;
    case "lightning":
      return data.sceneTotals?.lightningNodes ?? 0;
    case "nostr":
      return data.sceneTotals?.nostrRelays ?? 0;
  }
}

/** Cluster area follows the number of computers with a visible host (square root), with a floor so small networks stay legible. */
function computeRadii(data: NetworkData): ClusterRadii {
  const max = Math.max(...NETS.map((n) => visibleCount(data, n)), 1);
  const out = {} as ClusterRadii;
  for (const n of NETS) out[n] = BASE_RADIUS * Math.max(MIN_RADIUS_RATIO, Math.sqrt(visibleCount(data, n) / max));
  return out;
}

function clusterPosition(node: { x: number; y: number; z: number }, net: Net, radii: ClusterRadii): [number, number, number] {
  const r = radii[net];
  const [cx, cz] = CENTER[net];
  return [node.x * r + cx, node.y * r, node.z * r + cz];
}

/** `radiusScale` keeps node grain size proportional to its cluster's radius, so a smaller cluster (e.g. Tor) doesn't turn into an overlapping blur of oversized nodes. */
function sizeFor(count: number, radiusScale: number): number {
  return (0.02 + 0.018 * Math.log2(1 + count)) * radiusScale;
}

/**
 * Cheap, stable per-ASN hash for desynced pulse phases — purely a visual
 * seed, doesn't need to match the server-side MurmurHash used for layout.
 * `salt` gives the two per-network instances of the same ASN different phases.
 */
function phaseFor(asn: string, salt: number): number {
  let h = salt;
  for (let i = 0; i < asn.length; i++) {
    h = (h * 31 + asn.charCodeAt(i)) | 0;
  }
  return ((Math.abs(h) % 1000) / 1000) * Math.PI * 2;
}

interface ClusterEntry {
  key: string;
  position: [number, number, number];
  color: string;
  baseScale: number;
  phase: number;
  selection: SelectedNode;
}

function PulsingNode({ entry, onSelect }: { entry: ClusterEntry; onSelect: SelectHandler }) {
  const ref = useRef<Object3D>(null!);
  const lastT = useRef(0);
  // Touch-shy bloom: a cursor pass triggers a quick contraction that
  // springs back, like Pandora's helicoradian recoiling from contact.
  const flinchAt = useRef(-10);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    lastT.current = t;
    const pulse = 1 + 0.16 * Math.sin(t * 0.6 + entry.phase);
    const sinceFlinch = t - flinchAt.current;
    const flinch =
      sinceFlinch >= 0 && sinceFlinch < 1.1
        ? 1 - 0.42 * Math.exp(-sinceFlinch * 5.5) * Math.cos(sinceFlinch * 13)
        : 1;
    ref.current.scale.setScalar(entry.baseScale * pulse * flinch);
  });

  return (
    <Instance
      ref={ref}
      position={entry.position}
      color={entry.color}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onSelect(entry.selection);
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
        flinchAt.current = lastT.current;
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    />
  );
}

/**
 * A single lumpy "spore/bud" shape, shared by every instance, built once by
 * displacing an icosahedron's vertices along their normals with a smooth
 * deterministic ripple. Reads as organic flora instead of a billiard ball,
 * without the cost of per-instance custom geometry.
 */
function useBudGeometry() {
  return useMemo(() => {
    const geo = new IcosahedronGeometry(1, 3);
    const pos = geo.attributes.position;
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const n = v.clone().normalize();
      const bump =
        0.22 * Math.sin(n.x * 5.2 + 1.3) * Math.cos(n.y * 4.1) +
        0.15 * Math.sin(n.z * 6.7 + n.x * 3.0) +
        0.08 * Math.sin(n.y * 9.1 + n.z * 4.4);
      v.addScaledVector(n, bump);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);
}

function NodeCloud({ entries, onSelect }: { entries: ClusterEntry[]; onSelect: SelectHandler }) {
  const budGeometry = useBudGeometry();

  return (
    <Instances limit={entries.length} range={entries.length}>
      <primitive object={budGeometry} attach="geometry" />
      <meshBasicMaterial toneMapped={false} />
      {entries.map((e) => (
        <PulsingNode key={e.key} entry={e} onSelect={onSelect} />
      ))}
    </Instances>
  );
}

interface LinkEntry {
  key: string;
  asn: string;
  points: [number, number, number][];
  width: number;
  opacity: number;
  speed: number;
  offset: number;
}

/** A small glowing bead traveling along a root's length, like a nerve signal through Eywa. */
function RootPulse({ link }: { link: LinkEntry }) {
  const ref = useRef<Object3D>(null!);

  useFrame(({ clock }) => {
    const t = (clock.elapsedTime * link.speed + link.offset) % 1;
    const idx = t * (link.points.length - 1);
    const i0 = Math.floor(idx);
    const i1 = Math.min(link.points.length - 1, i0 + 1);
    const f = idx - i0;
    const p0 = link.points[i0]!;
    const p1 = link.points[i1]!;
    ref.current.position.set(
      p0[0] + (p1[0] - p0[0]) * f,
      p0[1] + (p1[1] - p0[1]) * f,
      p0[2] + (p1[2] - p0[2]) * f,
    );
  });

  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.05, 8, 8]} />
      <meshBasicMaterial color={COLOR_LINK} toneMapped={false} transparent opacity={0.95} />
    </mesh>
  );
}

/**
 * Cross-layer highlight: for each provider that carries two or more of the
 * networks, roots run from its position in every network it hosts down to a
 * shared point under the middle of the scene. Thickness and brightness follow
 * the provider's combined share; a provider in three or four networks gets a
 * brighter root. Only the top providers are drawn, so it stays readable.
 */
function CrossLayerLinks({
  nodes,
  links: sceneLinks,
  radii,
  visible,
}: {
  nodes: NetworkNode[];
  links: SceneLink[];
  radii: ClusterRadii;
  visible: Record<Net, boolean>;
}) {
  const links = useMemo<LinkEntry[]>(() => {
    const byAsn = new Map(nodes.map((n) => [n.asn, n]));
    const maxWeight = Math.max(...sceneLinks.map((l) => l.weight), 0.0001);
    const out: LinkEntry[] = [];

    for (const l of sceneLinks) {
      const node = byAsn.get(l.asn);
      if (!node) continue;
      const present = NETS.filter((net) => visible[net] && weightIn(node, net) > 0);
      if (present.length < 2) continue;
      const strength = l.weight / maxWeight;
      const breadth = present.length >= 3 ? 1 : 0.65;
      // Each provider meets its roots at its own spot under the centre.
      const hub = new Vector3(
        Math.cos(phaseFor(l.asn, 11)) * 0.9,
        GROUND_Y + 0.3,
        Math.sin(phaseFor(l.asn, 11)) * 0.7,
      );
      for (const net of present) {
        const from = new Vector3(...clusterPosition(node, net, radii));
        const mid = from.clone().lerp(hub, 0.5);
        mid.y = GROUND_Y + 0.2 + strength * 0.4;
        const curve = new QuadraticBezierCurve3(from, mid, hub);
        out.push({
          key: `${l.asn}-${net}`,
          asn: l.asn,
          points: curve.getPoints(20).map((p) => [p.x, p.y, p.z] as [number, number, number]),
          width: (0.6 + strength * 3) * breadth,
          opacity: (0.1 + strength * 0.42) * breadth,
          speed: 0.05 + (phaseFor(l.asn + net, 9) / (Math.PI * 2)) * 0.09,
          offset: phaseFor(l.asn + net, 5) / (Math.PI * 2),
        });
      }
    }
    return out;
  }, [nodes, sceneLinks, radii, visible]);

  // Travelling beads only on the strongest roots, to keep phones smooth.
  const pulsed = new Set(sceneLinks.slice(0, 6).map((l) => l.asn));

  return (
    <>
      {links.map((link) => (
        <Line
          key={link.key}
          points={link.points}
          color={COLOR_LINK}
          lineWidth={link.width}
          transparent
          opacity={link.opacity}
          toneMapped={false}
        />
      ))}
      {links
        .filter((link) => pulsed.has(link.asn))
        .map((link) => (
          <RootPulse key={`${link.key}-pulse`} link={link} />
        ))}
    </>
  );
}

const UNIT_DE: Record<Net, string> = { bitcoin: "Knoten", tor: "Relays", lightning: "Knoten", nostr: "Relays" };

function ClusterLabel({ net, count, radii, lang }: { net: Net; count: number; radii: ClusterRadii; lang: Lang }) {
  const [cx, cz] = CENTER[net];
  const meta = NET_META[net];
  return (
    <Html position={[cx, radii[net] + 0.7, cz]} center style={{ pointerEvents: "none" }}>
      <div className="cluster-label">
        <div className="cluster-name" style={{ color: meta.color }}>
          {meta.name}
        </div>
        <div className="cluster-count">
          {fmtInt(count, lang)} {lang === "de" ? UNIT_DE[net] : meta.unit}
        </div>
      </div>
    </Html>
  );
}

/** Recursive side-branch for the ground texture's root veins. */
function genBranch(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  angle: number,
  width: number,
  depth: number,
) {
  if (depth <= 0 || width < 0.3) return;
  let x = x0;
  let y = y0;
  let a = angle;
  let w = width;
  const steps = 4 + Math.floor(Math.random() * 4);
  for (let s = 0; s < steps; s++) {
    a += (Math.random() - 0.5) * 0.5;
    const len = 8 + Math.random() * 10;
    const nx = x + Math.cos(a) * len;
    const ny = y + Math.sin(a) * len;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    x = nx;
    y = ny;
    w *= 0.9;
  }
  genBranch(ctx, x, y, a + (Math.random() > 0.5 ? 1 : -1) * 0.8, w * 0.7, depth - 1);
}

/** Dark soil gradient with faint bioluminescent glow pockets, baked once to a canvas texture. */
function useGroundTexture() {
  return useMemo(() => {
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d")!;

    const base = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    base.addColorStop(0, "#1a1d22");
    base.addColorStop(0.5, "#111317");
    base.addColorStop(1, "#0b0c0e");
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, size, size);

    // Branching root veins radiating outward, like Eywa's network glimpsed through soil —
    // kept faint so it reads as ground texture, not competing linework.
    ctx.strokeStyle = "rgba(236, 233, 225, 0.05)";
    ctx.lineCap = "round";
    const veinOrigins = 6;
    for (let v = 0; v < veinOrigins; v++) {
      let x = size / 2 + (Math.random() - 0.5) * size * 0.3;
      let y = size / 2 + (Math.random() - 0.5) * size * 0.3;
      let angle = Math.random() * Math.PI * 2;
      let width = 1.6 + Math.random() * 1.0;
      const steps = 9 + Math.floor(Math.random() * 6);
      for (let s = 0; s < steps; s++) {
        angle += (Math.random() - 0.5) * 0.6;
        const len = 12 + Math.random() * 16;
        const nx = x + Math.cos(angle) * len;
        const ny = y + Math.sin(angle) * len;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(nx, ny);
        ctx.stroke();
        x = nx;
        y = ny;
        width *= 0.94;
        if (s > 4 && Math.random() < 0.12) {
          genBranch(ctx, x, y, angle + (Math.random() > 0.5 ? 1 : -1) * 0.9, width * 0.7, 3);
        }
      }
    }

    for (let i = 0; i < 50; i++) {
      const x = Math.random() * size;
      const y = Math.random() * size;
      const r = 8 + Math.random() * 26;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
      glow.addColorStop(0, "rgba(236, 233, 225, 0.035)");
      glow.addColorStop(1, "rgba(236, 233, 225, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    return new CanvasTexture(canvas);
  }, []);
}

function GroundPlane() {
  const texture = useGroundTexture();
  return (
    <mesh position={[0, GROUND_Y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[42, 30]} />
      <meshBasicMaterial map={texture} toneMapped={false} transparent opacity={0.92} />
    </mesh>
  );
}

function SceneContents({
  lang,
  data,
  highQuality,
  isMobile,
  exploreMode,
  visible,
  onSelect,
}: {
  lang: Lang;
  data: NetworkData;
  highQuality: boolean;
  isMobile: boolean;
  exploreMode: boolean;
  visible: Record<Net, boolean>;
  onSelect: SelectHandler;
}) {
  const radii = useMemo<ClusterRadii>(() => computeRadii(data), [data]);

  const entries = useMemo<ClusterEntry[]>(() => {
    const out: ClusterEntry[] = [];
    for (const n of data.nodes) {
      for (const net of NETS) {
        if (!visible[net]) continue;
        const w = weightIn(n, net);
        if (w <= 0) continue;
        out.push({
          key: `${n.asn}-${net}`,
          position: clusterPosition(n, net, radii),
          color: NET_META[net].color,
          baseScale: sizeFor(w, radii[net] / BASE_RADIUS),
          phase: phaseFor(n.asn, NET_META[net].salt),
          selection: { side: net, node: n },
        });
      }
    }
    return out;
  }, [data.nodes, radii, visible]);

  return (
    <>
      <ResponsiveCamera />
      <Sparkles
        count={isMobile ? 40 : 90}
        scale={[17, 6, 13]}
        size={3}
        speed={0.3}
        color="#ece9e1"
        opacity={0.3}
      />
      <GroundPlane />
      <NodeCloud key={NETS.filter((n) => visible[n]).join()} entries={entries} onSelect={onSelect} />
      <CrossLayerLinks nodes={data.nodes} links={data.links ?? []} radii={radii} visible={visible} />
      {NETS.filter((net) => visible[net] && visibleCount(data, net) > 0).map((net) => (
        <ClusterLabel key={net} net={net} count={net === "bitcoin" ? data.bitcoin.node_count : visibleCount(data, net)} radii={radii} lang={lang} />
      ))}
      {/*
       * On mobile, OrbitControls is only mounted while exploreMode is on.
       * Its connect() sets `domElement.style.touchAction = 'none'` on
       * R3F's event-connected wrapper unconditionally, regardless of the
       * enabled/enableRotate props — so merely having it mounted, even
       * fully disabled, silently kills native touch scroll on the whole
       * page. Unmounting it (rather than toggling `enabled`) is the only
       * way to keep touch-action untouched until the user opts in via the
       * "explore" toggle; on unmount its cleanup restores touchAction to
       * 'auto'. Desktop is unaffected by this and keeps it always mounted.
       */}
      {(!isMobile || exploreMode) && (
        <OrbitControls
          enablePan={false}
          enableZoom={isMobile}
          enableRotate
          autoRotate={!exploreMode}
          autoRotateSpeed={0.8}
          enableDamping
          dampingFactor={0.05}
          minDistance={6}
          maxDistance={32}
          minPolarAngle={Math.PI * 0.32}
          maxPolarAngle={Math.PI * 0.58}
        />
      )}
      {highQuality && (
        <EffectComposer>
          <Bloom intensity={0.55} luminanceThreshold={0.22} luminanceSmoothing={0.4} mipmapBlur />
        </EffectComposer>
      )}
    </>
  );
}

function DetailPanel({
  sel,
  totals,
  hasPage,
  isMobile,
  onClose,
  lang,
}: {
  lang: Lang;
  sel: SelectedNode;
  totals: Record<Net, number>;
  hasPage: boolean;
  isMobile: boolean;
  onClose: () => void;
}) {
  const { node, side } = sel;
  const color = NET_META[side].color;
  const rows: { net: Net; count: number; label: string }[] = [
    { net: "bitcoin", count: node.bitcoinCount, label: lang === "de" ? "Bitcoin-Knoten" : "Bitcoin nodes" },
    { net: "tor", count: node.torCount, label: lang === "de" ? "Tor-Relays" : "Tor relays" },
    { net: "lightning", count: node.lightningNodes ?? 0, label: lang === "de" ? "Lightning-Knoten" : "Lightning nodes" },
    { net: "nostr", count: node.nostrRelays ?? 0, label: lang === "de" ? "Nostr-Relays" : "Nostr relays" },
  ];
  const lnShare = totals.lightning > 0 ? ((node.lightningCapacity ?? 0) / totals.lightning) * 100 : 0;
  const shareOf = (net: Net, count: number) => {
    if (net === "lightning") return lnShare;
    const t = totals[net];
    return t > 0 ? (count / t) * 100 : 0;
  };
  const name = node.providerName ?? node.asName ?? node.category;

  return (
    <div
      style={{
        position: "absolute",
        ...(isMobile
          ? { top: "0.75rem", left: "0.75rem", right: "0.75rem", width: "auto" }
          : { top: "1rem", left: "1rem", width: "min(19rem, calc(100% - 2rem))" }),
        background: "rgba(17,19,23,0.97)",
        border: "1px solid var(--line-2)",
        borderLeft: `3px solid ${color}`,
        borderRadius: "6px",
        padding: "0.85rem 1rem",
        fontFamily: "var(--sans)",
        color: "var(--text)",
        zIndex: 2,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem" }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: "0.95rem", fontWeight: 600 }}>{name}</div>
          <div style={{ fontSize: "0.78rem", color: "var(--muted)", marginTop: "0.1rem" }}>
            {node.asn}, {node.country}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label={lang === "de" ? "Schließen" : "Close"}
          style={{ background: "none", border: "none", color: "var(--muted)", cursor: "pointer", fontSize: "1.1rem", lineHeight: 1, padding: 0 }}
        >
          ×
        </button>
      </div>
      <div style={{ marginTop: "0.6rem", fontSize: "0.8rem", display: "grid", gap: "0.25rem" }}>
        {rows
          .filter((r) => r.count > 0)
          .map((r) => (
            <div key={r.net} style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: r.net === side ? 600 : 400 }}>
              <span className="dot" style={{ background: NET_META[r.net].color }} />
              <span style={{ flex: 1 }}>
                {fmtInt(r.count, lang)} {r.label}
              </span>
              <span style={{ color: "var(--muted)", fontVariantNumeric: "tabular-nums" }}>
                {fmtDec(shareOf(r.net, r.count), lang, 1, 1)}{lang === "de" ? "\u00a0%" : "%"}{r.net === "lightning" ? (lang === "de" ? " der Kapazität" : " of capacity") : ""}
              </span>
            </div>
          ))}
      </div>
      {hasPage && (
        <a href={`/hosts/${node.asn.toLowerCase()}`} style={{ display: "inline-block", marginTop: "0.6rem", fontSize: "0.78rem" }}>
          {lang === "de" ? "Seite des Hosters" : "Provider page"}
        </a>
      )}
    </div>
  );
}

// Stable across renders: passing fresh object/array literals as Canvas
// props on every parent re-render (e.g. after a click updates `selected`)
// makes R3F treat them as changed config and reinitialize the renderer,
// which can leave a blank frame under software rendering.
const CAMERA_CONFIG = { position: [0, 4.2, 11] as [number, number, number], fov: 48 };
const GL_CONFIG = { antialias: false, powerPreference: "high-performance" as const };
const DPR_HIGH: [number, number] = [1, 2];
const DPR_LOW = 1;

export default function Scene({ data }: { data: NetworkData | null }) {
  const lang = useLang();
  const de = lang === "de";
  const isMobile = useIsMobile();
  const [highQuality, setHighQuality] = useState(true);
  const [selected, setSelected] = useState<SelectedNode | null>(null);
  const [exploreMode, setExploreMode] = useState(false);
  const [visible, setVisible] = useState<Record<Net, boolean>>({ bitcoin: true, tor: true, lightning: true, nostr: true });
  const autoQualitySet = useRef(false);

  // Default effects off on phones/small screens (once), without fighting a
  // manual toggle afterward.
  useEffect(() => {
    if (isMobile && !autoQualitySet.current) {
      autoQualitySet.current = true;
      setHighQuality(false);
    }
  }, [isMobile]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <Canvas
        camera={CAMERA_CONFIG}
        dpr={highQuality ? DPR_HIGH : DPR_LOW}
        gl={GL_CONFIG}
        onPointerMissed={() => setSelected(null)}
      >
        <color attach="background" args={["#0b0c0e"]} />
        <Suspense fallback={null}>
          {data && (
            <SceneContents
              lang={lang}
              data={data}
              highQuality={highQuality}
              isMobile={isMobile}
              exploreMode={exploreMode}
              visible={visible}
              onSelect={setSelected}
            />
          )}
        </Suspense>
      </Canvas>

      <button type="button" className="scene-btn scene-effects" onClick={() => setHighQuality((q) => !q)} aria-pressed={highQuality}>
        {highQuality ? (de ? "Glühen an" : "Glow on") : de ? "Glühen aus" : "Glow off"}
      </button>

      {isMobile && (
        <button
          type="button"
          className="scene-btn scene-explore"
          onClick={() => setExploreMode((e) => !e)}
          aria-pressed={exploreMode}
        >
          {exploreMode ? (de ? "Fertig" : "Done") : de ? "Drehen und zoomen" : "Rotate and zoom"}
        </button>
      )}

      {data && (
        <div className="scene-toggles" role="group" aria-label={de ? "Angezeigte Netze" : "Networks shown"}>
          {NETS.filter((net) => visibleCount(data, net) > 0).map((net) => (
            <button
              key={net}
              type="button"
              className="scene-toggle"
              aria-pressed={visible[net]}
              onClick={() => setVisible((v) => ({ ...v, [net]: !v[net] }))}
            >
              <span className="dot" style={{ background: NET_META[net].color }} />
              {NET_META[net].name}
            </button>
          ))}
        </div>
      )}

      {selected && data && (
        <DetailPanel
          lang={lang}
          sel={selected}
          totals={{
            bitcoin: data.bitcoin.resolved_count ?? data.bitcoin.node_count,
            tor: data.tor.relay_count,
            lightning: data.sceneTotals?.lightningCapacity ?? 0,
            nostr: data.sceneTotals?.nostrRelays ?? 0,
          }}
          hasPage={data.hostSlugs?.includes(selected.node.asn.toLowerCase()) ?? false}
          isMobile={isMobile}
          onClose={() => setSelected(null)}
        />
      )}

      {!data && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "var(--muted)",
            fontFamily: "var(--sans)",
            fontSize: 14,
          }}
        >
          {de ? "Netzdaten werden geladen …" : "Loading network data…"}
        </div>
      )}
    </div>
  );
}
