import { useState } from 'react'
import { Link } from 'react-router-dom'
import about from '../data/about.json'
import InteractiveResume from '../components/InteractiveResume'
import usePageTitle from '../hooks/usePageTitle'

export default function ResumePage() {
  usePageTitle('Resume')
  const [expandAll, setExpandAll] = useState(false)

  return (
    <div className="print-resume-shell relative min-h-screen pt-24 pb-20 px-6 overflow-hidden">
      <div aria-hidden="true" className="no-print pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 right-0 w-[34rem] h-[34rem] max-w-full rounded-full bg-yellow-500/[0.06] blur-[130px]" />
      </div>

      <div className="max-w-4xl mx-auto">
        <div className="no-print flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
          <div>
            <p className="flex items-center gap-3 text-yellow-500 text-xs uppercase tracking-[0.2em] mb-3">
              <span className="h-px w-8 bg-yellow-600/50" aria-hidden="true" />
              Print-ready view
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-white">Resume</h1>
            <p className="text-slate-400 text-sm mt-2">
              {about.title} · {about.company}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setExpandAll((prev) => !prev)}
              className="border border-slate-700 hover:border-yellow-600/40 text-slate-300 hover:text-yellow-500 text-xs rounded-full px-4 py-2 transition-colors"
            >
              {expandAll ? 'Collapse details' : 'Expand all details'}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="bg-yellow-500 hover:bg-yellow-400 text-[#0d1b2a] font-semibold text-xs rounded-full px-5 py-2 transition-colors"
            >
              Print / Save PDF
            </button>
            <Link
              to="/experience"
              className="text-slate-400 hover:text-yellow-500 text-xs transition-colors px-2 py-2"
            >
              Full experience →
            </Link>
          </div>
        </div>

        <InteractiveResume pinnedSkill={null} onClearPin={() => {}} expandAll={expandAll} />
      </div>
    </div>
  )
}
