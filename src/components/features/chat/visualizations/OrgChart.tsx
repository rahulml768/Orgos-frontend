'use client'

/**
 * OrgChart — the company's AI hierarchy as a react-flow diagram.
 *
 * dagre computes the layout from nodes+edges (never trust LLM/DB coordinates);
 * react-flow renders it with pan/zoom so a large org stays usable on mobile.
 * Custom node styling per kind (company → department → director → …) gives the
 * hierarchy visual weight without color-coding identity.
 */

import { useMemo } from 'react'
import {
  Background, Controls, Handle, Position, ReactFlow,
  type Edge, type Node, type NodeProps,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import dagre from 'dagre'
import type { OrgEdge, OrgNode, OrgNodeKind } from './types'

const NODE_W = 176
const NODE_H = 52

// Visual weight by level — darker/heavier at the top, lighter for specialists.
const KIND_STYLE: Record<OrgNodeKind, { box: string; label: string; sub: string; dot: string }> = {
  company:    { box: 'border-[#0D0D0D] bg-[#0D0D0D]', label: 'text-white', sub: 'text-white/55', dot: 'bg-white' },
  department: { box: 'border-[#C7B9F5] bg-[#F5F3FF]', label: 'text-[#0D0D0D]', sub: 'text-[#7C3AED]', dot: 'bg-[#7C3AED]' },
  director:   { box: 'border-[#BFDBFE] bg-[#EFF6FF]', label: 'text-[#0D0D0D]', sub: 'text-[#2563EB]', dot: 'bg-[#2563EB]' },
  manager:    { box: 'border-[#BBF7D0] bg-[#F0FDF4]', label: 'text-[#0D0D0D]', sub: 'text-[#059669]', dot: 'bg-[#059669]' },
  specialist: { box: 'border-[#E8E8EC] bg-white', label: 'text-[#0D0D0D]', sub: 'text-[#72727E]', dot: 'bg-[#C4C4CC]' },
}

type OrgNodeData = { label: string; sublabel?: string; nodeKind: OrgNodeKind }

function OrgNodeCard({ data }: NodeProps) {
  const d = data as OrgNodeData
  const s = KIND_STYLE[d.nodeKind]
  // Left→right layout: edges enter on the left, leave on the right.
  return (
    <div className={`flex h-[52px] w-44 items-center gap-2 rounded-[10px] border-[1.5px] px-3 ${s.box}`}>
      <Handle type="target" position={Position.Left} className="!h-1.5 !w-1.5 !border-0 !bg-[#C4C4CC]" />
      <span className={`h-2 w-2 shrink-0 rounded-full ${s.dot}`} />
      <div className="min-w-0">
        <p className={`truncate text-[12px] font-bold leading-tight ${s.label}`}>{d.label}</p>
        {d.sublabel && <p className={`truncate text-[10px] leading-tight ${s.sub}`}>{d.sublabel}</p>}
      </div>
      <Handle type="source" position={Position.Right} className="!h-1.5 !w-1.5 !border-0 !bg-[#C4C4CC]" />
    </div>
  )
}

const NODE_TYPES = { org: OrgNodeCard }

function layout(nodes: OrgNode[], edges: OrgEdge[]): { rfNodes: Node[]; rfEdges: Edge[] } {
  const g = new dagre.graphlib.Graph()
  g.setDefaultEdgeLabel(() => ({}))
  // Left→right: a wide org (many siblings under one lead) becomes a tall-but-narrow
  // tree that fits the chat column width instead of a very wide one you must zoom out
  // to read. Vertical scroll for the sibling stack is the natural gesture.
  g.setGraph({ rankdir: 'LR', nodesep: 16, ranksep: 56, marginx: 8, marginy: 8 })
  nodes.forEach(n => g.setNode(n.id, { width: NODE_W, height: NODE_H }))
  edges.forEach(e => g.setEdge(e.source, e.target))
  dagre.layout(g)

  const rfNodes: Node[] = nodes.map(n => {
    const p = g.node(n.id)
    return {
      id: n.id,
      type: 'org',
      position: { x: (p?.x ?? 0) - NODE_W / 2, y: (p?.y ?? 0) - NODE_H / 2 },
      data: { label: n.label, sublabel: n.sublabel, nodeKind: n.kind },
      draggable: false,
      connectable: false,
    }
  })
  const rfEdges: Edge[] = edges.map((e, i) => ({
    id: `e${i}`,
    source: e.source,
    target: e.target,
    type: 'smoothstep',
    style: { stroke: '#D4D4D8', strokeWidth: 1.5 },
  }))
  return { rfNodes, rfEdges }
}

export function OrgChart({ nodes, edges }: { nodes: OrgNode[]; edges: OrgEdge[] }) {
  const { rfNodes, rfEdges } = useMemo(() => layout(nodes, edges), [nodes, edges])
  // Left→right layout: the frame's height is driven by the WIDEST rank (the biggest
  // sibling stack), which in LR runs vertically — so a flat team of many specialists
  // gets a taller frame, and a deep-but-narrow org a shorter one.
  const breadth = useMemo(() => {
    const parentOf = new Map(edges.map(e => [e.target, e.source]))
    const depthOf = (id: string): number => {
      let d = 0
      let cur: string | undefined = id
      const seen = new Set<string>()
      while (cur && parentOf.has(cur) && !seen.has(cur)) {
        seen.add(cur)
        cur = parentOf.get(cur)
        d++
      }
      return d
    }
    const perRank = new Map<number, number>()
    for (const n of nodes) {
      const d = depthOf(n.id)
      perRank.set(d, (perRank.get(d) ?? 0) + 1)
    }
    return Math.max(1, ...perRank.values())
  }, [nodes, edges])
  const height = Math.min(560, Math.max(200, breadth * 62 + 30))
  return (
    <div className="w-full overflow-hidden rounded-[10px] border border-[#F1F1F3] bg-[#FCFCFD]" style={{ height }}>
      <ReactFlow
        nodes={rfNodes}
        edges={rfEdges}
        nodeTypes={NODE_TYPES}
        fitView
        fitViewOptions={{ padding: 0.15 }}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={false}
        nodesConnectable={false}
        edgesFocusable={false}
        minZoom={0.3}
        maxZoom={1.5}
        panOnScroll
        zoomOnScroll={false}
      >
        <Background color="#E8E8EC" gap={18} size={1} />
        <Controls showInteractive={false} position="bottom-right" />
      </ReactFlow>
    </div>
  )
}
