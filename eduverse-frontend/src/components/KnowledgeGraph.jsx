import React, { useCallback, useEffect, useState } from "react";
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "reactflow";
import "reactflow/dist/style.css";
import {
  Save,
  Loader2,
  Lock,
  Unlock,
  Plus,
  Trash2,
  Link2,
} from "lucide-react";
import api from "../api/client";

const NODE_TYPES_LIST = [
  { value: "video", label: "Video lecture" },
  { value: "reading", label: "Reading" },
  { value: "quiz", label: "Quiz" },
  { value: "coding", label: "Coding challenge" },
  { value: "assignment", label: "Assignment" },
  { value: "concept", label: "Concept" },
];

function newDraftNodeData(label = "New concept") {
  return {
    label,
    type: "concept",
    p_class: null,
    p_class_percent: null,
    prereqs_met: true,
    unlocked: false,
    locked: true,
    threshold_percent: 80,
    bkt_note: "Save graph to persist. Mastery appears after server aggregates.",
    isDraft: true,
  };
}

function BktNode({ data }) {
  const unlocked = Boolean(data.unlocked);
  const hasP = data.p_class != null || data.p_class_percent != null;
  const p =
    data.p_class_percent ??
    (data.p_class != null ? Math.round(data.p_class * 100) : null);
  const thr = data.threshold_percent ?? 80;

  return (
    <div
      className={`rounded-lg border-2 px-2 py-2 text-left min-w-[150px] max-w-[200px] shadow-md ${
        unlocked
          ? "border-emerald-500/90 bg-emerald-950/50"
          : "border-amber-600/70 bg-slate-900/95"
      }`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-slate-400 !w-2 !h-2 !border-0"
      />
      <div className="flex items-start justify-between gap-1">
        <span className="font-medium text-white text-[11px] leading-tight">
          {data.label}
        </span>
        {unlocked ? (
          <Unlock size={14} className="text-emerald-400 shrink-0" aria-label="Unlocked" />
        ) : (
          <Lock size={14} className="text-amber-400 shrink-0" aria-label="Locked" />
        )}
      </div>
      <div className="text-[10px] text-slate-300 mt-1">
        P<sub>class</sub> {hasP ? `${p}%` : "—"} · threshold ≥{thr}%
      </div>
      {data.prereqs_met === false && (
        <div className="text-[9px] text-amber-200/90 mt-0.5">
          Prerequisite below threshold
        </div>
      )}
      <div className="text-[9px] text-slate-500 mt-0.5 leading-tight">
        {data.bkt_note || "Class mean P(know) from student mastery"}
      </div>
      {data.isDraft && (
        <div className="text-[9px] text-sky-300/90 mt-0.5">Not saved yet</div>
      )}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-slate-400 !w-2 !h-2 !border-0"
      />
    </div>
  );
}

const nodeTypes = { bkt: BktNode };

const defaultEdgeOptions = {
  style: { strokeWidth: 2, stroke: "#94a3b8" },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    width: 18,
    height: 18,
    color: "#94a3b8",
  },
};

function GraphToolbar({ nodes, edges, setNodes, setEdges }) {
  const { screenToFlowPosition } = useReactFlow();

  const addNode = useCallback(() => {
    const id = `n-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const position = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2 - 120,
    });
    setNodes((nds) => [
      ...nds,
      {
        id,
        type: "bkt",
        position,
        data: newDraftNodeData(),
      },
    ]);
  }, [setNodes, screenToFlowPosition]);

  const removeSelected = useCallback(() => {
    const rmNodes = new Set(nodes.filter((n) => n.selected).map((n) => n.id));
    if (rmNodes.size > 0) {
      setNodes((nds) => nds.filter((n) => !rmNodes.has(n.id)));
      setEdges((eds) =>
        eds.filter((e) => !rmNodes.has(e.source) && !rmNodes.has(e.target))
      );
      return;
    }
    setEdges((eds) => eds.filter((e) => !e.selected));
  }, [nodes, setNodes, setEdges]);

  return (
    <Panel position="top-left" className="!m-2">
      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-600 bg-slate-900/95 px-2 py-2 shadow-lg">
        <button
          type="button"
          onClick={addNode}
          className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
        >
          <Plus size={14} />
          Add node
        </button>
        <button
          type="button"
          onClick={removeSelected}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-500 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
        >
          <Trash2 size={14} />
          Remove selected
        </button>
        <span className="hidden sm:inline text-[10px] text-slate-400 max-w-[200px]">
          <Link2 size={12} className="inline mr-1" />
          Drag from a node&apos;s bottom dot to another&apos;s top dot to add a prerequisite edge.
        </span>
      </div>
    </Panel>
  );
}

function NodeEditPanel({ selectedId, nodes, setNodes }) {
  const node = nodes.find((n) => n.id === selectedId);
  if (!selectedId || !node) return null;

  const d = node.data || {};

  const apply = (patch) => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedId
          ? { ...n, data: { ...n.data, ...patch, isDraft: n.data?.isDraft ?? true } }
          : n
      )
    );
  };

  return (
    <Panel position="top-right" className="!m-2">
      <div className="w-[220px] rounded-lg border border-slate-600 bg-slate-900/95 p-3 shadow-lg text-left">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 mb-2">
          Node properties
        </p>
        <label className="text-[10px] text-slate-500">Label</label>
        <input
          className="mt-0.5 w-full rounded border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-white mb-2"
          value={d.label ?? ""}
          onChange={(e) => apply({ label: e.target.value })}
        />
        <label className="text-[10px] text-slate-500">Type</label>
        <select
          className="mt-0.5 w-full rounded border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-white"
          value={d.type || "concept"}
          onChange={(e) => apply({ type: e.target.value })}
        >
          {NODE_TYPES_LIST.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <p className="text-[9px] text-slate-500 mt-2 leading-snug">
          Prerequisite direction: edge points from prerequisite → dependent node.
        </p>
      </div>
    </Panel>
  );
}

function KnowledgeGraphCanvas({ courseId = null, showSave = true }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [threshold, setThreshold] = useState(0.8);
  const [selectedId, setSelectedId] = useState(null);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = courseId ? { params: { course_id: courseId } } : {};
      const { data } = await api.get("/nodes/", params);
      if (typeof data.mastery_threshold === "number") {
        setThreshold(data.mastery_threshold);
      }
      const rawNodes = Array.isArray(data?.nodes) ? data.nodes : [];
      const rawEdges = Array.isArray(data?.edges) ? data.edges : [];

      setNodes(
        rawNodes.map((node, i) => {
          const d = node.data || {};
          return {
            id: String(node.id),
            type: "bkt",
            data: {
              label: d.label ?? `Concept ${i + 1}`,
              type: d.type ?? "default",
              p_class: d.p_class,
              p_class_percent: d.p_class_percent,
              prereqs_met: d.prereqs_met,
              unlocked: d.unlocked,
              locked: d.locked,
              threshold_percent: d.threshold_percent,
              bkt_note: d.bkt_note,
              isDraft: false,
            },
            position: node.position || { x: (i % 4) * 220, y: Math.floor(i / 4) * 140 },
          };
        })
      );

      setEdges(
        rawEdges.map((edge) => ({
          id: String(edge.id),
          source: String(edge.source),
          target: String(edge.target),
          animated: true,
          ...defaultEdgeOptions,
        }))
      );
      setSelectedId(null);
    } catch (e) {
      console.error(e);
      setError("Could not load graph from API.");
      setNodes([]);
      setEdges([]);
    } finally {
      setLoading(false);
    }
  }, [courseId, setNodes, setEdges]);

  useEffect(() => {
    loadGraph();
  }, [loadGraph]);

  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            ...defaultEdgeOptions,
            animated: true,
          },
          eds
        )
      ),
    [setEdges]
  );

  const saveGraph = async () => {
    if (!courseId) return;
    setSaving(true);
    try {
      const payload = {
        nodes: nodes.map((n) => ({
          id: n.id,
          label: n.data?.label,
          node_type: n.data?.type || "concept",
          position: n.position,
          data: {
            label: n.data?.label,
            type: n.data?.type,
          },
        })),
        edges: edges.map((e) => ({
          source: e.source,
          target: e.target,
        })),
      };
      await api.post(`/courses/${courseId}/graph/`, payload);
      await loadGraph();
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.detail || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const miniColor = useCallback((n) => {
    const u = n.data?.unlocked;
    if (u === true) return "#34d399";
    if (u === false) return "#f59e0b";
    return "#6366f1";
  }, []);

  const canEdit = Boolean(courseId);
  const loadingEmpty = loading && nodes.length === 0 && !error;

  if (loadingEmpty) {
    return (
      <div className="flex h-[420px] w-full items-center justify-center rounded-xl bg-slate-900 text-slate-400 text-sm">
        Loading concept graph…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {courseId && (
        <p className="text-xs text-slate-600">
          Add nodes, connect prerequisites by dragging between handles, edit labels in the
          panel. Unlock when class P(know) ≥ {Math.round(threshold * 100)}% and prerequisites
          meet the same bar.
        </p>
      )}
      {!courseId && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
          Open a course graph to add nodes and save. Here you can still pan/zoom the
          combined view.
        </p>
      )}
      {showSave && courseId && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={saveGraph}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 text-white text-sm font-medium px-4 py-2 hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
            Save graph
          </button>
        </div>
      )}
      <div className="relative h-[min(70vh,560px)] w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
        {error && (
          <div className="absolute top-2 left-2 z-10 rounded-lg bg-amber-500/90 text-slate-900 text-xs px-3 py-2 max-w-md">
            {error}
          </div>
        )}
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, n) => setSelectedId(n.id)}
          onPaneClick={() => setSelectedId(null)}
          defaultEdgeOptions={defaultEdgeOptions}
          deleteKeyCode={["Backspace", "Delete"]}
          fitView
          fitViewOptions={{ padding: 0.2 }}
          snapToGrid
          snapGrid={[16, 16]}
        >
          <GraphToolbar
            nodes={nodes}
            edges={edges}
            setNodes={setNodes}
            setEdges={setEdges}
          />
          <NodeEditPanel
            selectedId={selectedId}
            nodes={nodes}
            setNodes={setNodes}
          />
          <Background color="#334155" gap={16} />
          <Controls className="!bg-slate-800 !border-slate-600" />
          <MiniMap
            nodeColor={miniColor}
            maskColor="rgba(15, 23, 42, 0.85)"
            className="!bg-slate-900"
          />
        </ReactFlow>
        <div className="absolute bottom-2 left-2 flex flex-wrap gap-3 text-[10px] text-slate-400 bg-slate-900/80 rounded px-2 py-1 pointer-events-none">
          <span className="flex items-center gap-1">
            <Unlock size={12} className="text-emerald-400" /> Unlocked
          </span>
          <span className="flex items-center gap-1">
            <Lock size={12} className="text-amber-400" /> Locked
          </span>
        </div>
      </div>
    </div>
  );
}

export default function KnowledgeGraph(props) {
  return (
    <ReactFlowProvider>
      <KnowledgeGraphCanvas {...props} />
    </ReactFlowProvider>
  );
}
