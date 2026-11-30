import { useState } from 'react'
import projects from '../data/projects.json'
import ProjectCard from '../components/ProjectCard'
import Reveal from '../components/Reveal'
import usePageTitle from '../hooks/usePageTitle'

// Lead with flagship completed HQ relocations, build-outs, and scalable workplace systems.
const featured = [
  'vanta-sf-hq-ops',
  'fintech-hq-build-out',
  'bridge-hq-relocation',
  'klaviyo-office-redesign',
  'bridge-records-migration',
  'klaviyo-coi-tracker',
  'optisign-werqwise',
  'office-ops-playbook',
  'aesthetic-space-design',
  'bridge-amenity-program',
  'events-culture',
]
const featuredProjects = featured.map(id => projects.find(p => p.id === id)).filter(Boolean)

const STATUS_FILTERS = ['All', 'Ongoing', 'Completed']

export default function ProjectsPage() {
  usePageTitle('Projects')
  const [statusFilter, setStatusFilter] = useState('All')

  const visibleProjects =
    statusFilter === 'All'
      ? featuredProjects
      : featuredProjects.filter((project) => project.status === statusFilter)

  return (
    <div className="relative min-h-screen pt-24 pb-24 px-6 overflow-hidden">
      {/* Subtle depth to match the hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 right-0 w-[34rem] h-[34rem] max-w-full rounded-full bg-yellow-500/[0.06] blur-[130px]" />
      </div>
      <div className="max-w-5xl mx-auto">
        <p className="flex items-center gap-3 text-yellow-500 text-xs uppercase tracking-[0.2em] mb-3">
          <span className="h-px w-8 bg-yellow-600/50" aria-hidden="true" />
          Portfolio
        </p>
        <h1 className="font-serif text-5xl font-bold text-white mb-4">Projects</h1>
        <p className="text-slate-400 text-lg mb-4 max-w-2xl">
          Office build-outs, headquarters relocations, executive logistics, and AI-assisted operational systems from planning through delivery.
        </p>
        <p className="text-slate-500 text-sm mb-8 max-w-2xl">
          Flip any card for highlights and tags. Open a case study for full metrics, milestones, and what I drove.
        </p>

        <div className="flex flex-wrap items-center gap-2 mb-10" role="group" aria-label="Filter projects by status">
          {STATUS_FILTERS.map((label) => {
            const active = statusFilter === label
            const count =
              label === 'All'
                ? featuredProjects.length
                : featuredProjects.filter((p) => p.status === label).length
            return (
              <button
                key={label}
                type="button"
                onClick={() => setStatusFilter(label)}
                aria-pressed={active}
                className={`rounded-full px-4 py-1.5 text-xs border transition-colors ${
                  active
                    ? 'border-yellow-500 bg-yellow-500/15 text-yellow-400 font-semibold'
                    : 'border-slate-700 text-slate-400 hover:border-yellow-600/40 hover:text-yellow-500'
                }`}
              >
                {label} <span className="opacity-75 ml-1">{count}</span>
              </button>
            )
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleProjects.map((project, i) => (
            <Reveal key={project.id} delay={(i % 3) * 80} className="h-full">
              <ProjectCard project={project} />
            </Reveal>
          ))}
        </div>
      </div>
    </div>
  )
}
