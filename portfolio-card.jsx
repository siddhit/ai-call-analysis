import { useState } from "react";

const ProjectCard = () => {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="max-w-4xl mx-auto p-6 font-sans">
      {/* Card */}
      <div className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100">

        {/* Header with pipeline diagram */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-700 p-8 text-white">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-blue-300 uppercase tracking-wider mb-1">Case Study</p>
              <h2 className="text-2xl font-bold">Sales Call Analysis Pipeline</h2>
              <p className="text-slate-300 mt-2 max-w-xl">
                Automated pipeline to extract call recordings from a legacy dashboard with no API,
                transcribe them, and analyze what language converts prospects into customers.
              </p>
            </div>
            <a
              href="https://github.com/siddhit/ai-call-analysis"
              target="_blank"
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg text-sm transition-colors"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/></svg>
              View Code
            </a>
          </div>

          {/* Mini pipeline diagram */}
          <div className="flex items-center gap-2 mt-6 text-xs font-mono overflow-x-auto pb-2">
            <div className="bg-red-500/20 border border-red-400/30 rounded-lg px-3 py-2 text-center min-w-fit">
              <div className="text-red-300 font-bold">Scrape</div>
              <div className="text-red-200/60">Puppeteer</div>
            </div>
            <div className="text-slate-500">→</div>
            <div className="bg-yellow-500/20 border border-yellow-400/30 rounded-lg px-3 py-2 text-center min-w-fit">
              <div className="text-yellow-300 font-bold">Download</div>
              <div className="text-yellow-200/60">URL + tqdm</div>
            </div>
            <div className="text-slate-500">→</div>
            <div className="bg-green-500/20 border border-green-400/30 rounded-lg px-3 py-2 text-center min-w-fit">
              <div className="text-green-300 font-bold">Fix Audio</div>
              <div className="text-green-200/60">FFmpeg</div>
            </div>
            <div className="text-slate-500">→</div>
            <div className="bg-blue-500/20 border border-blue-400/30 rounded-lg px-3 py-2 text-center min-w-fit">
              <div className="text-blue-300 font-bold">Transcribe</div>
              <div className="text-blue-200/60">Deepgram</div>
            </div>
            <div className="text-slate-500">→</div>
            <div className="bg-purple-500/20 border border-purple-400/30 rounded-lg px-3 py-2 text-center min-w-fit">
              <div className="text-purple-300 font-bold">Analyze</div>
              <div className="text-purple-200/60">GPT-4</div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-8">
          {/* Tech stack pills */}
          <div className="flex flex-wrap gap-2 mb-6">
            {["Python", "Node.js", "Puppeteer", "Deepgram", "OpenAI GPT-4", "FFmpeg", "pandas", "tqdm"].map(tech => (
              <span key={tech} className="bg-slate-100 text-slate-600 text-xs font-medium px-3 py-1 rounded-full">
                {tech}
              </span>
            ))}
          </div>

          {/* The Story */}
          <div className="space-y-4 text-slate-600 text-sm leading-relaxed">
            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">The Problem</h3>
              <p>
                Our outsourced call handling service ran on a legacy dashboard with <strong>no API and no data export</strong>.
                I needed to extract 150+ call recordings, figure out what was being said on successful vs. failed sales calls,
                and turn those insights into better marketing.
              </p>
            </div>

            <div>
              <h3 className="text-base font-semibold text-slate-900 mb-2">What I Built</h3>
              <p>
                <strong>First attempt</strong>: Puppeteer scripts to scrape the dashboard DOM — worked for extracting interaction IDs
                but was brittle against the Blazor/MudBlazor dynamic selectors.
              </p>
              <p className="mt-2">
                <strong>What shipped</strong>: Discovered each recording had a predictable URL pattern. Exported filtered interaction
                lists to Excel, then batch-downloaded all MP3s using session cookies for auth. Fixed corrupt audio with FFmpeg,
                transcribed with Deepgram, and ran two tiers of GPT-4 analysis — per-call evaluations and batch marketing keyword extraction.
              </p>
            </div>

            {expanded && (
              <>
                <div>
                  <h3 className="text-base font-semibold text-slate-900 mb-2">Key Challenges</h3>
                  <p>
                    <strong>No API access</strong> — had to reverse-engineer the dashboard's internal endpoints by inspecting network requests.
                    <strong> Corrupt audio</strong> — many downloads had encoding issues; added FFmpeg validation to skip bad files gracefully.
                    <strong> Token limits</strong> — combined transcripts into batches of 5 with filler-word preprocessing to stay within GPT-4 context windows.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900 mb-2">The Outcome</h3>
                  <p>
                    The analysis revealed specific phrases prospects responded positively to — things like urgency triggers
                    ("before Christmas"), quality signals ("real stone," "engineered panels"), and pain-point language
                    ("water damage," "accessibility"). These were <strong>injected directly into our paid media and social marketing copy</strong>,
                    informing Google PPC keywords, landing page CTAs, and Facebook ad targeting.
                  </p>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-slate-900 mb-2">What I Learned</h3>
                  <p>
                    When there's no API, make one — URL pattern discovery was more reliable than DOM scraping on dynamic frameworks.
                    Validate everything — FFmpeg checks saved hours of debugging.
                    The supplier eventually changed their URL patterns, breaking the pipeline — a reminder that scraping solutions have a shelf life.
                  </p>
                </div>
              </>
            )}
          </div>

          {/* Expand/collapse */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-4 text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
          >
            {expanded ? "Show less ↑" : "Read full case study ↓"}
          </button>

          {/* Stats bar */}
          <div className="grid grid-cols-4 gap-4 mt-8 pt-6 border-t border-gray-100">
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">150+</div>
              <div className="text-xs text-slate-500">Calls Processed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">4</div>
              <div className="text-xs text-slate-500">Pipeline Stages</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">5</div>
              <div className="text-xs text-slate-500">APIs Integrated</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-slate-900">2</div>
              <div className="text-xs text-slate-500">Analysis Tiers</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectCard;
