"use client";

import React, { useMemo, useState } from "react";
import {
  LHM_INTERACTION_MODES,
  LHM_KNOWLEDGE_REGISTRY,
  LHM_PILOT_COHORT,
  LHM_DRAFT_PRICING_CATALOG,
  getLhmPrivacyBoundary,
  runSimulatedLhmSession,
} from "@/lib/ai/lhm";
import { LhmDemoReviewPanel } from "@/components/LhmDemoReviewPanel";

type WorkspaceScope = "personal" | "organizational";

export default function LhmPrototypePage() {
  const [workspace, setWorkspace] = useState<WorkspaceScope>("organizational");
  const [callerCohort, setCallerCohort] = useState<string>(LHM_PILOT_COHORT);
  const [mode, setMode] = useState<string>(LHM_INTERACTION_MODES[0]?.id ?? "mentor");
  const [topic, setTopic] = useState<string>("APC Leadership alignment check-in");
  const [selectedSourceIds, setSelectedSourceIds] = useState<string[]>(["APC-KNOW-001", "APC-KNOW-002"]);

  const privacyBoundary = useMemo(() => getLhmPrivacyBoundary(workspace), [workspace]);

  const sessionOutput = useMemo(
    () =>
      runSimulatedLhmSession({
        workspace,
        callerCohort,
        mode: mode as (typeof LHM_INTERACTION_MODES)[number]["id"],
        topic,
        knowledgeSourceIds: selectedSourceIds,
      }),
    [workspace, callerCohort, mode, topic, selectedSourceIds]
  );

  const toggleSource = (id: string) => {
    setSelectedSourceIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Nonconnected Prototype Status Banner */}
      <section className="apc-card border border-amber-500/40 bg-amber-500/10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#c1121f]">
              LHM™ (Logical Human Mentor) — Nonconnected Prototype
            </p>
            <h1 className="mt-1 text-2xl font-black">
              APC Leadership Pilot Sandbox (Personal &amp; Organizational Development)
            </h1>
          </div>
          <div className="flex flex-wrap gap-2 font-mono text-xs">
            <span className="rounded border px-2.5 py-1 font-bold">STATUS: DRAFT</span>
            <span className="rounded border px-2.5 py-1 font-bold">CONNECTION: NOT_CONNECTED</span>
            <span className="rounded border px-2.5 py-1 font-bold">isSimulatedDemo: true</span>
          </div>
        </div>
        <p className="mt-3 text-sm text-zinc-600">
          Simulated local prototype only. Human decision authority remains required; no live external LLMs,
          databases, or billing systems are connected. Strictly separate from HERMES™, APC Command AI, and
          Mission Intelligence™.
        </p>
      </section>

      <LhmDemoReviewPanel className="apc-card space-y-4 p-6" />

      {/* Workspace Isolation & Pilot Gate */}
      <section className="grid gap-5 lg:grid-cols-2">
        <article className="apc-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">1. Workspace &amp; Pilot Cohort Gate</h2>
            <span className="font-mono text-xs">DRAFT</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["personal", "organizational"] as const).map((ws) => (
              <button
                key={ws}
                type="button"
                onClick={() => setWorkspace(ws)}
                className={`rounded border px-3 py-1.5 text-sm capitalize ${workspace === ws ? "border-[#c1121f] font-bold" : ""}`}
              >
                {ws} Development
              </button>
            ))}
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-bold uppercase" htmlFor="caller-cohort">
              Simulated Caller Cohort (Pilot Gate: {LHM_PILOT_COHORT})
            </label>
            <select
              id="caller-cohort"
              value={callerCohort}
              onChange={(e) => setCallerCohort(e.target.value)}
              className="w-full rounded border bg-transparent p-2 text-sm"
            >
              <option value={LHM_PILOT_COHORT}>{LHM_PILOT_COHORT} (Authorized Pilot)</option>
              <option value="general_staff">general_staff (Blocked by Pilot Guard)</option>
            </select>
          </div>
          <pre className="overflow-x-auto rounded bg-zinc-950 p-3 text-xs text-zinc-100">
            {JSON.stringify(privacyBoundary, null, 2)}
          </pre>
        </article>

        {/* 8 Interaction Modes */}
        <article className="apc-card space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">2. Interaction Mode ({LHM_INTERACTION_MODES.length} Modes)</h2>
            <span className="font-mono text-xs">NOT_CONNECTED</span>
          </div>
          <select
            aria-label="LHM Interaction Mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
            className="w-full rounded border bg-transparent p-2 text-sm"
          >
            {LHM_INTERACTION_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} — {m.primaryFocus}
              </option>
            ))}
          </select>
          <div className="space-y-1">
            <label className="block text-xs font-bold uppercase" htmlFor="lhm-topic">
              Simulated Session Topic
            </label>
            <input
              id="lhm-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded border bg-transparent p-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase">Draft Knowledge Sources (APC-KNOW-001–008 / 7 Access Classes)</p>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {LHM_KNOWLEDGE_REGISTRY.map((src) => (
                <label key={src.id} className="flex items-center gap-1.5 rounded border p-1.5">
                  <input
                    type="checkbox"
                    checked={selectedSourceIds.includes(src.id)}
                    onChange={() => toggleSource(src.id)}
                  />
                  <span className="font-mono">{src.id}</span>
                  <span className="truncate opacity-75">({src.accessClassification})</span>
                </label>
              ))}
            </div>
          </div>
        </article>
      </section>

      {/* Simulated Session Output */}
      <section className="apc-card space-y-3 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black">3. Simulated LHM™ Session Output</h2>
          <span className="font-mono text-xs">
            recordStatus: {sessionOutput.recordStatus} | integrationStatus: {sessionOutput.integrationStatus} | isSimulatedDemo: {String(sessionOutput.isSimulatedDemo)}
          </span>
        </div>
        <pre className="overflow-x-auto rounded bg-zinc-950 p-4 text-xs text-zinc-100">
          {JSON.stringify(sessionOutput, null, 2)}
        </pre>
      </section>

      {/* Draft Knowledge Registry & Subscription Tiers */}
      <section className="grid gap-5 lg:grid-cols-2">
        <article className="apc-card space-y-2 p-6">
          <h2 className="text-lg font-black">Knowledge Registry (DRAFT / NOT_CONNECTED)</h2>
          <ul className="space-y-2 text-xs">
            {LHM_KNOWLEDGE_REGISTRY.map((item) => (
              <li key={item.id} className="rounded border p-2.5">
                <div className="flex items-center justify-between font-bold">
                  <span>{item.id}: {item.title}</span>
                  <span className="font-mono">{item.lifecycleStatus}</span>
                </div>
                <p className="mt-1 text-zinc-600">{item.summary}</p>
                <p className="mt-1 font-mono text-[11px] opacity-75">
                  Owner: {item.owner} | Classification: {item.accessClassification} | Status: {item.connectionStatus}
                </p>
              </li>
            ))}
          </ul>
        </article>

        <article className="apc-card space-y-2 p-6">
          <h2 className="text-lg font-black">Pricing Catalog (Simulated — No Live Billing)</h2>
          <ul className="space-y-2 text-xs">
            {LHM_DRAFT_PRICING_CATALOG.map((entry) => (
              <li key={entry.sku} className="rounded border p-2.5">
                <div className="flex items-center justify-between font-bold">
                  <span>{entry.tierName} ({entry.sku})</span>
                  <span className="font-mono">{entry.lifecycleStatus} / {entry.connectionStatus}</span>
                </div>
                <p className="mt-1 text-zinc-600">{entry.summary}</p>
                <p className="mt-1 font-mono">
                  Simulated only: ${entry.simulatedMonthlyUsd}/month or ${entry.simulatedAnnualUsd}/year per {entry.billingUnit.replace('simulated_', '')}
                </p>
                <p className="mt-1 text-zinc-600">
                  Access scope: {entry.accessScope.join(', ')} | Human approval required | Non-binding
                </p>
              </li>
            ))}
          </ul>
        </article>
      </section>
    </main>
  );
}
