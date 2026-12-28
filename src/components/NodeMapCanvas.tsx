'use client';

import { useMemo } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Edge,
  Node,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { RoadmapNodeData } from '@/types/nexnode';
import { RoadmapNodeCard } from './RoadmapNodeCard';
import { useTheme } from './ThemeProvider';

interface NodeMapCanvasProps {
  nodes: RoadmapNodeData[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

const nodeTypes = {
  roadmapNode: RoadmapNodeCard,
};

const COLS_PER_ROW = 4;
const X_GAP = 316;
const Y_GAP = 172;

export function NodeMapCanvas({
  nodes,
  selectedNodeId,
  onSelectNode,
}: NodeMapCanvasProps) {
  const { theme } = useTheme();
  const canvasBg = theme === 'dark' ? '#0b0e14' : '#f8fafc';
  const dotColor = theme === 'dark' ? '#1e2636' : '#cbd5e1';

  const flowNodes: Node[] = useMemo(() => {
    return nodes.map((n, idx) => {
      const row = Math.floor(idx / COLS_PER_ROW);
      const colInRow = idx % COLS_PER_ROW;
      const col = row % 2 === 0 ? colInRow : COLS_PER_ROW - 1 - colInRow;

      return {
        id: n.id,
        type: 'roadmapNode',
        position: {
          x: col * X_GAP + 48,
          y: row * Y_GAP + 48,
        },
        data: {
          nodeData: n,
          isSelected: selectedNodeId === n.id,
          onSelect: onSelectNode,
        },
      };
    });
  }, [nodes, selectedNodeId, onSelectNode]);

  const flowEdges: Edge[] = useMemo(() => {
    return nodes.slice(0, -1).map((n, idx) => {
      const next = nodes[idx + 1];
      const currentRow = Math.floor(idx / COLS_PER_ROW);
      const nextRow = Math.floor((idx + 1) / COLS_PER_ROW);

      let sourceHandle = 'right-s';
      let targetHandle = 'left-t';

      if (nextRow > currentRow) {
        sourceHandle = 'bottom-s';
        targetHandle = 'top-t';
      } else if (currentRow % 2 === 1) {
        sourceHandle = 'left-s';
        targetHandle = 'right-t';
      }

      const isIlluminated = n.status === 'completed';
      const isActivePath =
        n.status === 'active' ||
        next.status === 'active' ||
        next.status === 'frozen';

      return {
        id: `edge-${n.id}-${next.id}`,
        source: n.id,
        target: next.id,
        sourceHandle,
        targetHandle,
        type: 'smoothstep',
        animated: isActivePath,
        style: {
          stroke: isIlluminated
            ? '#10b981'
            : isActivePath
            ? theme === 'dark'
              ? '#3b82f6'
              : '#0070f3'
            : theme === 'dark'
            ? '#3b4459'
            : '#cbd5e1',
          strokeWidth: isIlluminated || isActivePath ? 2.2 : 1.5,
          strokeDasharray: isIlluminated ? undefined : '5 5',
        },
      };
    });
  }, [nodes, theme]);

  return (
    <div className="w-full h-full" style={{ backgroundColor: canvasBg }}>
      <ReactFlow
        nodes={flowNodes}
        edges={flowEdges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={{ padding: 0.28, maxZoom: 0.95 }}
        minZoom={0.45}
        maxZoom={1.35}
        proOptions={{ hideAttribution: true }}
        style={{ backgroundColor: canvasBg }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={22}
          size={1.2}
          color={dotColor}
          bgColor={canvasBg}
        />
        <Controls position="bottom-left" showInteractive={false} />
      </ReactFlow>
    </div>
  );
}
