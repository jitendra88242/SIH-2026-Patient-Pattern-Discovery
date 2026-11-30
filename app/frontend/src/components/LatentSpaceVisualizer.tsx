"use client";

import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { fetchLatent3D } from "../lib/api";
import { Latent3DResponse, LatentPoint, LatentCentroid } from "../types/api";
import {
  Orbit,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Layers,
  Sparkles,
  Info,
  Compass,
  Eye,
  Sliders,
  Filter,
} from "lucide-react";

const CLUSTER_COLORS = [
  "#0d9488", // 0: Teal
  "#e11d48", // 1: Rose
  "#8b5cf6", // 2: Violet
  "#3b82f6", // 3: Blue
  "#f59e0b", // 4: Amber
  "#10b981", // 5: Emerald
  "#6366f1", // 6: Indigo
  "#ec4899", // 7: Pink
  "#f97316", // 8: Orange
  "#06b6d4", // 9: Cyan
];

export function LatentSpaceVisualizer() {
  const [data, setData] = useState<Latent3DResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Projection Mode: '3D' vs '2D' (PC1 vs PC2)
  const [projectionMode, setProjectionMode] = useState<"3D" | "2D">("3D");

  // 3D Camera State
  const [rotX, setRotX] = useState<number>(0.4); // elevation (pitch)
  const [rotY, setRotY] = useState<number>(0.8); // azimuth (yaw)
  const [zoom, setZoom] = useState<number>(1.0);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);

  // Selection & Hover State
  const [selectedCluster, setSelectedCluster] = useState<number | null>(null);
  const [hoveredItem, setHoveredItem] = useState<{
    type: "point" | "centroid";
    item: LatentPoint | LatentCentroid;
    screenX: number;
    screenY: number;
  } | null>(null);

  // Drag & Touch interaction refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    fetchLatent3D()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || "Failed to load 3D latent data."))
      .finally(() => setLoading(false));
  }, []);

  // Camera Presets
  const setCameraDefault = () => {
    setRotX(0.4);
    setRotY(0.8);
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
  };

  const setCameraTopView = () => {
    setRotX(Math.PI / 2 - 0.08); // Looking down from top
    setRotY(0.0);
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
  };

  const setCameraSideView = () => {
    setRotX(0.0); // Side view
    setRotY(Math.PI / 2);
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
  };

  const resetAll = () => {
    setCameraDefault();
    setSelectedCluster(null);
    setProjectionMode("3D");
  };

  // Render 3D Scene onto 2D Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Handle high DPI displays
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const cx = width / 2 + panX;
    const cy = height / 2 + panY;
    const baseScale = Math.min(width, height) * 0.95 * zoom;

    // Rotation matrices
    const effectiveRotX = projectionMode === "2D" ? 0 : rotX;
    const effectiveRotY = projectionMode === "2D" ? 0 : rotY;

    const cosX = Math.cos(effectiveRotX);
    const sinX = Math.sin(effectiveRotX);
    const cosY = Math.cos(effectiveRotY);
    const sinY = Math.sin(effectiveRotY);

    const project = (x: number, y: number, z: number) => {
      if (projectionMode === "2D") {
        // Standard 2D PCA: x = PC1, y = PC2
        const px = cx + x * baseScale * 0.9;
        const py = cy - y * baseScale * 0.9;
        return { px, py, depth: 0 };
      }

      // Rotate around Y (yaw)
      const x1 = cosY * x + sinY * z;
      const y1 = y;
      const z1 = -sinY * x + cosY * z;

      // Rotate around X (pitch)
      const x2 = x1;
      const y2 = cosX * y1 - sinX * z1;
      const z2 = sinX * y1 + cosX * z1;

      // Perspective projection
      const cameraDist = 3.6;
      const fov = cameraDist / (cameraDist + z2);
      const px = cx + x2 * baseScale * fov;
      const py = cy - y2 * baseScale * fov;

      return { px, py, depth: z2 };
    };

    // Draw coordinate bounding box or 2D Cartesian axes
    if (projectionMode === "3D") {
      ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
      ctx.lineWidth = 1;
      const axisExtent = 0.55;
      const corners = [
        project(-axisExtent, -axisExtent, -axisExtent),
        project(axisExtent, -axisExtent, -axisExtent),
        project(axisExtent, axisExtent, -axisExtent),
        project(-axisExtent, axisExtent, -axisExtent),
        project(-axisExtent, -axisExtent, axisExtent),
        project(axisExtent, -axisExtent, axisExtent),
        project(axisExtent, axisExtent, axisExtent),
        project(-axisExtent, axisExtent, axisExtent),
      ];

      const edges = [
        [0, 1], [1, 2], [2, 3], [3, 0], // back
        [4, 5], [5, 6], [6, 7], [7, 4], // front
        [0, 4], [1, 5], [2, 6], [3, 7], // connectors
      ];

      ctx.beginPath();
      edges.forEach(([i, j]) => {
        ctx.moveTo(corners[i].px, corners[i].py);
        ctx.lineTo(corners[j].px, corners[j].py);
      });
      ctx.stroke();
    } else {
      // 2D Orthogonal Axes
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      // X axis (PC1)
      ctx.moveTo(cx - baseScale * 0.55, cy);
      ctx.lineTo(cx + baseScale * 0.55, cy);
      // Y axis (PC2)
      ctx.moveTo(cx, cy - baseScale * 0.55);
      ctx.lineTo(cx, cy + baseScale * 0.55);
      ctx.stroke();

      // Axis labels
      ctx.fillStyle = "rgba(100, 116, 139, 0.85)";
      ctx.font = "10px monospace";
      ctx.fillText("PC1 (9.7% Var)", cx + baseScale * 0.38, cy - 6);
      ctx.fillText("PC2 (9.5% Var)", cx + 8, cy - baseScale * 0.48);
    }

    // Collect all renderable entities for depth-sorting
    type RenderItem = {
      type: "point" | "centroid";
      x: number;
      y: number;
      z: number;
      depth: number;
      screenX: number;
      screenY: number;
      clusterId: number;
      color: string;
      data: LatentPoint | LatentCentroid;
    };

    const renderList: RenderItem[] = [];

    // Points (340 test encounters)
    data.points.forEach((p) => {
      const { px, py, depth } = project(p.x, p.y, p.z);
      renderList.push({
        type: "point",
        x: p.x,
        y: p.y,
        z: p.z,
        depth,
        screenX: px,
        screenY: py,
        clusterId: p.cluster_id,
        color: CLUSTER_COLORS[p.cluster_id % CLUSTER_COLORS.length],
        data: p,
      });
    });

    // Centroids (10 presentation centroids)
    data.centroids.forEach((c) => {
      const { px, py, depth } = project(c.x, c.y, c.z);
      renderList.push({
        type: "centroid",
        x: c.x,
        y: c.y,
        z: c.z,
        depth: depth + 0.05, // Slightly elevate centroids in Z order
        screenX: px,
        screenY: py,
        clusterId: c.cluster_id,
        color: CLUSTER_COLORS[c.cluster_id % CLUSTER_COLORS.length],
        data: c,
      });
    });

    // Sort by depth (farthest first)
    renderList.sort((a, b) => a.depth - b.depth);

    // Draw elements with selection highlights
    renderList.forEach((item) => {
      const isFiltered =
        selectedCluster !== null && item.clusterId !== selectedCluster;
      const isHovered =
        hoveredItem &&
        hoveredItem.type === item.type &&
        hoveredItem.item === item.data;

      if (item.type === "point") {
        const radius = isHovered ? 6.5 : isFiltered ? 2.0 : 3.8;
        const alpha = isFiltered ? 0.12 : isHovered ? 1.0 : 0.8;

        ctx.fillStyle = item.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(item.screenX, item.screenY, radius, 0, Math.PI * 2);
        ctx.fill();

        // Highlight ring if selected or hovered
        if (isHovered || (!isFiltered && selectedCluster === item.clusterId)) {
          ctx.strokeStyle = item.color;
          ctx.lineWidth = isHovered ? 2 : 1;
          ctx.stroke();
        }
      } else {
        // Centroid marker (Diamond)
        const size = isHovered ? 13 : isFiltered ? 6 : 9.5;
        const alpha = isFiltered ? 0.22 : 1.0;

        ctx.fillStyle = item.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(item.screenX, item.screenY - size);
        ctx.lineTo(item.screenX + size, item.screenY);
        ctx.lineTo(item.screenX, item.screenY + size);
        ctx.lineTo(item.screenX - size, item.screenY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = isHovered ? 2.5 : 1.8;
        ctx.stroke();

        // Centroid label badge when active or hovered
        if (!isFiltered || isHovered) {
          ctx.fillStyle = item.color;
          ctx.font = "bold 9px monospace";
          ctx.fillText(`P${item.clusterId + 1}`, item.screenX + size + 3, item.screenY + 3);
        }
      }
    });

    ctx.globalAlpha = 1.0;
  }, [
    data,
    rotX,
    rotY,
    zoom,
    panX,
    panY,
    selectedCluster,
    hoveredItem,
    projectionMode,
  ]);

  // Mouse & Touch interaction handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !data) return;

    if (isDraggingRef.current && projectionMode === "3D") {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };

      if (e.shiftKey || e.buttons === 2) {
        setPanX((prev) => prev + dx);
        setPanY((prev) => prev + dy);
      } else {
        setRotY((prev) => prev + dx * 0.008);
        setRotX((prev) =>
          Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, prev + dy * 0.008))
        );
      }
      return;
    } else if (isDraggingRef.current && projectionMode === "2D") {
      const dx = e.clientX - lastMousePosRef.current.x;
      const dy = e.clientY - lastMousePosRef.current.y;
      lastMousePosRef.current = { x: e.clientX, y: e.clientY };
      setPanX((prev) => prev + dx);
      setPanY((prev) => prev + dy);
      return;
    }

    // Hover detection
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const cx = width / 2 + panX;
    const cy = height / 2 + panY;
    const baseScale = Math.min(width, height) * 0.95 * zoom;

    const effectiveRotX = projectionMode === "2D" ? 0 : rotX;
    const effectiveRotY = projectionMode === "2D" ? 0 : rotY;

    const cosX = Math.cos(effectiveRotX);
    const sinX = Math.sin(effectiveRotX);
    const cosY = Math.cos(effectiveRotY);
    const sinY = Math.sin(effectiveRotY);

    const project = (x: number, y: number, z: number) => {
      if (projectionMode === "2D") {
        return { px: cx + x * baseScale * 0.9, py: cy - y * baseScale * 0.9 };
      }
      const x1 = cosY * x + sinY * z;
      const y1 = y;
      const z1 = -sinY * x + cosY * z;
      const x2 = x1;
      const y2 = cosX * y1 - sinX * z1;
      const z2 = sinX * y1 + cosX * z1;
      const cameraDist = 3.6;
      const fov = cameraDist / (cameraDist + z2);
      return { px: cx + x2 * baseScale * fov, py: cy - y2 * baseScale * fov };
    };

    // Check centroids first
    let found = false;
    for (const c of data.centroids) {
      if (selectedCluster !== null && c.cluster_id !== selectedCluster) continue;
      const { px, py } = project(c.x, c.y, c.z);
      const dist = Math.hypot(px - mouseX, py - mouseY);
      if (dist < 13) {
        setHoveredItem({
          type: "centroid",
          item: c,
          screenX: px,
          screenY: py,
        });
        found = true;
        break;
      }
    }

    if (!found) {
      for (const p of data.points) {
        if (selectedCluster !== null && p.cluster_id !== selectedCluster) continue;
        const { px, py } = project(p.x, p.y, p.z);
        const dist = Math.hypot(px - mouseX, py - mouseY);
        if (dist < 9) {
          setHoveredItem({
            type: "point",
            item: p,
            screenX: px,
            screenY: py,
          });
          found = true;
          break;
        }
      }
    }

    if (!found) {
      setHoveredItem(null);
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  // Touch Support
  const handleTouchStart = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (e.touches.length === 1) {
      isDraggingRef.current = true;
      lastMousePosRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLCanvasElement>) => {
    if (isDraggingRef.current && e.touches.length === 1 && projectionMode === "3D") {
      const dx = e.touches[0].clientX - lastMousePosRef.current.x;
      const dy = e.touches[0].clientY - lastMousePosRef.current.y;
      lastMousePosRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };

      setRotY((prev) => prev + dx * 0.008);
      setRotX((prev) =>
        Math.max(-Math.PI / 2 + 0.05, Math.min(Math.PI / 2 - 0.05, prev + dy * 0.008))
      );
    }
  };

  const activeClusterDetails = useMemo(() => {
    if (!data || selectedCluster === null) return null;
    return data.centroids.find((c) => c.cluster_id === selectedCluster) || null;
  }, [data, selectedCluster]);

  const varianceText = useMemo(() => {
    if (!data) return "26.6%";
    return projectionMode === "2D"
      ? `${((data.explained_variance_ratio[0] + data.explained_variance_ratio[1]) * 100).toFixed(1)}% (PC1+PC2)`
      : `${(data.total_explained_variance * 100).toFixed(1)}% (PC1+PC2+PC3)`;
  }, [data, projectionMode]);

  return (
    <section
      id="latent-space"
      aria-labelledby="latent-space-heading"
      className="space-y-6 scroll-mt-24"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <Orbit className="h-3.5 w-3.5" />
            </span>
            <span className="font-mono text-xs font-semibold text-teal-800 dark:text-teal-400 uppercase tracking-wider">
              02 · 3D Latent Representation Space
            </span>
          </div>
          <h2
            id="latent-space-heading"
            className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]"
          >
            Interactive Latent Space Explorer
          </h2>
          <p className="mt-1 text-sm sm:text-base text-[var(--text-secondary)] max-w-3xl leading-relaxed">
            Genuine PCA projection of the 30-dimensional SVD presentation representations. Visualizes 340 held-out test encounters mapped to the 10 discovered presentation centroids.
          </p>
        </div>

        {/* 2D / 3D & Camera Control Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 2D / 3D Toggle */}
          <div className="inline-flex rounded-lg border border-[var(--border-default)] bg-[var(--surface)] p-0.5 text-xs sm:text-sm font-semibold">
            <button
              type="button"
              onClick={() => setProjectionMode("3D")}
              className={`rounded-md px-3 py-1.5 transition ${
                projectionMode === "3D"
                  ? "bg-slate-900 text-white dark:bg-slate-800 dark:text-teal-300 shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              3D Orbit
            </button>
            <button
              type="button"
              onClick={() => setProjectionMode("2D")}
              className={`rounded-md px-3 py-1.5 transition ${
                projectionMode === "2D"
                  ? "bg-slate-900 text-white dark:bg-slate-800 dark:text-teal-300 shadow-sm"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              2D Plane
            </button>
          </div>

          {/* Camera Angles (3D only) */}
          {projectionMode === "3D" && (
            <>
              <button
                type="button"
                onClick={setCameraTopView}
                aria-label="Top view"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
              >
                <span>Top</span>
              </button>
              <button
                type="button"
                onClick={setCameraSideView}
                aria-label="Side view"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
              >
                <span>Side</span>
              </button>
            </>
          )}

          {/* Zoom & Reset */}
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.8, z * 1.15))}
            aria-label="Zoom in"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.4, z * 0.85))}
            aria-label="Zoom out"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={resetAll}
            aria-label="Reset camera and filters"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-default)] bg-[var(--surface)] px-2.5 py-1.5 text-xs sm:text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)] transition"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Interactive Stage */}
      <div className="grid gap-6 lg:grid-cols-4">
        {/* Canvas Stage (3 Cols) */}
        <div className="relative rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-3 sm:p-5 shadow-sm lg:col-span-3 flex flex-col justify-between overflow-hidden">
          <div className="relative h-[500px] w-full cursor-grab active:cursor-grabbing rounded-xl bg-[var(--canvas-subtle)] overflow-hidden">
            <canvas
              ref={canvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              onMouseLeave={handleMouseUp}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleMouseUp}
              className="h-full w-full block"
            />

            {/* Hover Tooltip Overlay */}
            {hoveredItem && (
              <div
                className="pointer-events-none absolute z-20 rounded-xl border border-[var(--border-default)] bg-[var(--surface-overlay)] px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md transition-all duration-75 max-w-xs space-y-1.5"
                style={{
                  left: Math.min(
                    hoveredItem.screenX + 14,
                    canvasRef.current?.clientWidth ? canvasRef.current.clientWidth - 230 : 0
                  ),
                  top: Math.min(
                    hoveredItem.screenY - 14,
                    canvasRef.current?.clientHeight ? canvasRef.current.clientHeight - 110 : 0
                  ),
                }}
              >
                {hoveredItem.type === "centroid" ? (
                  <>
                    <div className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-full"
                        style={{
                          backgroundColor:
                            CLUSTER_COLORS[
                              hoveredItem.item.cluster_id % CLUSTER_COLORS.length
                            ],
                        }}
                      />
                      <span>Centroid #{hoveredItem.item.cluster_id + 1}</span>
                    </div>
                    <p className="text-[11px] font-semibold text-[var(--text-secondary)] leading-snug">
                      {(hoveredItem.item as LatentCentroid).pattern_name}
                    </p>
                    <div className="text-[10px] font-mono text-[var(--text-muted)] pt-0.5">
                      PCA 3D: [{(hoveredItem.item as LatentCentroid).x.toFixed(3)},{" "}
                      {(hoveredItem.item as LatentCentroid).y.toFixed(3)},{" "}
                      {(hoveredItem.item as LatentCentroid).z.toFixed(3)}]
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 text-[10px] font-mono text-[var(--text-muted)] border-b border-[var(--border-subtle)] pb-1">
                      <span>Note ID: #{(hoveredItem.item as LatentPoint).id}</span>
                      <span className="font-bold text-teal-800 dark:text-teal-400">
                        cos = {(hoveredItem.item as LatentPoint).cosine_sim.toFixed(4)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-primary)] leading-snug">
                      {(hoveredItem.item as LatentPoint).pattern_name}
                    </p>
                    <div className="text-[10px] font-mono text-[var(--text-muted)]">
                      {(hoveredItem.item as LatentPoint).is_confident
                        ? "Confident Match (≥ H6 Cutoff)"
                        : "Out-of-Distribution (< H6 Cutoff)"}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Canvas Bottom Telemetry Strip & Legend */}
            <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)] bg-[var(--surface)]/85 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
                  <span className="inline-block h-2.5 w-2.5 bg-slate-400 dark:bg-slate-300 transform rotate-45 border border-white" />
                  <span>Diamonds = 10 Centroids</span>
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2 rounded-full bg-teal-600 dark:bg-teal-400" />
                  <span>Dots = 340 Test Encounters</span>
                </span>
              </div>
              <span className="text-xs text-teal-800 dark:text-teal-400 font-bold">
                Explained Variance: {varianceText}
              </span>
            </div>
          </div>

          {/* Cluster Filter Pill Cluster */}
          <div className="mt-3.5 pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-[var(--text-muted)] mr-1 uppercase tracking-wider font-mono">
              Isolate Cluster:
            </span>
            <button
              type="button"
              onClick={() => setSelectedCluster(null)}
              className={`rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                selectedCluster === null
                  ? "bg-slate-900 text-white dark:bg-slate-800 dark:text-teal-300 shadow-sm"
                  : "border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)]"
              }`}
            >
              All (10)
            </button>
            {CLUSTER_COLORS.map((color, idx) => {
              const isSelected = selectedCluster === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedCluster(isSelected ? null : idx)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs sm:text-sm font-mono font-semibold transition ${
                    isSelected
                      ? "ring-2 ring-slate-900 dark:ring-white bg-[var(--canvas-subtle)] font-bold text-[var(--text-primary)] shadow-sm"
                      : "border border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--canvas-subtle)]"
                  }`}
                >
                  <span
                    className="inline-block h-2 w-2 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span>P{idx + 1}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Cluster Inspector Side Panel (1 Col) */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--surface)] p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
              <Layers className="h-4 w-4 text-teal-700 dark:text-teal-400" />
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase tracking-wider">
                {activeClusterDetails
                  ? `Cluster #${activeClusterDetails.cluster_id + 1} Inspector`
                  : "Latent Manifold Details"}
              </h3>
            </div>

            {activeClusterDetails ? (
              <div className="space-y-3.5 text-xs sm:text-sm">
                <div>
                  <span className="block font-mono text-xs text-[var(--text-muted)] uppercase">
                    Archetype Definition
                  </span>
                  <p className="mt-0.5 font-bold text-[var(--text-primary)] text-base sm:text-lg leading-snug">
                    {activeClusterDetails.pattern_name}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 border-y border-[var(--border-subtle)] py-2.5 text-xs sm:text-sm">
                  <div>
                    <span className="block font-mono text-xs text-[var(--text-muted)]">
                      Training Size
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {activeClusterDetails.train_size} notes
                    </span>
                  </div>
                  <div>
                    <span className="block font-mono text-xs text-[var(--text-muted)]">
                      Corpus Fraction
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-teal-800 dark:text-teal-400">
                      {(activeClusterDetails.train_fraction * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div>
                  <span className="block font-mono text-xs font-bold text-[var(--text-muted)] uppercase tracking-wider mb-2">
                    Defining Vocabulary
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeClusterDetails.top_terms.map((term) => (
                      <span
                        key={term}
                        className="rounded bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1 text-xs sm:text-sm font-mono font-medium text-teal-900 dark:text-teal-300 border border-teal-200/60 dark:border-teal-900/60"
                      >
                        {term}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 text-xs font-mono text-[var(--text-muted)] border-t border-[var(--border-subtle)]">
                  Centroid (PCA 3D): [{activeClusterDetails.x.toFixed(3)},{" "}
                  {activeClusterDetails.y.toFixed(3)},{" "}
                  {activeClusterDetails.z.toFixed(3)}]
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-xs sm:text-sm text-[var(--text-secondary)]">
                <p className="leading-relaxed">
                  Click any cluster pill below the viewer or hover over data points in the space to inspect the underlying archetype definition.
                </p>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--canvas-subtle)] p-3.5 space-y-2 font-mono text-xs sm:text-sm">
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Latent Space:</span>
                    <span className="font-semibold text-[var(--text-primary)]">30-dim SVD</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Projection:</span>
                    <span className="font-semibold text-[var(--text-primary)]">PCA ({projectionMode})</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Explained Variance:</span>
                    <span className="font-bold text-teal-800 dark:text-teal-400">
                      {varianceText}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--text-muted)]">Held-out Notes:</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {data ? data.n_points : 340}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Scientific Labeling Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 text-xs sm:text-sm space-y-2 text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
              <Info className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span>Scientific Projection Notice</span>
            </div>
            <p className="leading-relaxed text-xs sm:text-[13px]">
              This {projectionMode} visualization is a low-dimensional PCA projection of the original 30-dimensional SVD latent presentation space.
              It serves visual topology exploration; all clinical case matches are computed across all 30 dimensions.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
