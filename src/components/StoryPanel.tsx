import { Download } from 'lucide-react';
import type { StoryReport } from '../types/supplyChain';

interface StoryPanelProps {
  story: StoryReport;
  onExportStory: () => void;
}

export function StoryPanel({ story, onExportStory }: StoryPanelProps) {
  return (
    <section
      id="story-desk"
      aria-labelledby="story-desk-heading"
      className="rounded-xl border border-slate-200 bg-white"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
        <div className="max-w-4xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
            Executive Story Desk
          </p>
          <h2
            id="story-desk-heading"
            className="mt-1 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
          >
            {story.headline}
          </h2>
        </div>
        <button
          type="button"
          onClick={onExportStory}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
        >
          <Download className="h-3.5 w-3.5" />
          Export Story (.txt)
        </button>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="space-y-6 p-6 lg:col-span-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Context
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{story.context}</p>
          </div>
          <div className="border-t border-slate-100 pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Insight
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">{story.insight}</p>
          </div>
        </div>

        <div className="p-6 lg:col-span-7">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Action — 3 Prioritised Manager Decisions
          </h3>
          <ol className="mt-3 divide-y divide-slate-100">
            {story.actions.map((action) => (
              <li key={action.priority} className="py-3.5 first:pt-1 last:pb-0">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-xs font-bold text-teal-700">
                    {action.priority}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{action.title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {action.rationale}
                    </p>
                    <p className="mt-1.5 font-mono text-xs text-slate-500">
                      KPI to monitor: <span className="font-semibold text-slate-700">{action.kpiToMonitor}</span>
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
