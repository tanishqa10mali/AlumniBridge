import React from 'react';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800 bg-slate-900/40 py-16 px-6">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-block rounded-full bg-blue-500/10 px-3 py-1 text-xs font-semibold text-blue-400 border border-blue-500/20 mb-4">
            Welcome to AlumniBridge Platform
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl text-white">
            Connect, Inspire & Grow with Your <span className="text-blue-400">Alumni Network</span>
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-slate-400 text-sm sm:text-base">
            Bridge the gap between current students, faculty, and successful graduates. Discover mentorship, career guidance, and upcoming campus events.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              to="/alumni-directory"
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-500 transition-all"
            >
              Explore Directory
            </Link>
            <Link
              to="/events"
              className="rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700 transition-all"
            >
              View Events
            </Link>
          </div>
        </div>
      </section>

      {/* Platform Stats Counter */}
      <section className="border-b border-slate-800 bg-slate-950 py-8 px-6">
        <div className="mx-auto max-w-5xl grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <p className="text-2xl font-bold text-blue-400">1,200+</p>
            <p className="text-xs text-slate-400 mt-1">Verified Alumni</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <p className="text-2xl font-bold text-green-400">150+</p>
            <p className="text-xs text-slate-400 mt-1">Top Hiring Companies</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <p className="text-2xl font-bold text-purple-400">45+</p>
            <p className="text-xs text-slate-400 mt-1">Campus Events</p>
          </div>
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
            <p className="text-2xl font-bold text-amber-400">98%</p>
            <p className="text-xs text-slate-400 mt-1">Mentorship Success</p>
          </div>
        </div>
      </section>

      {/* Main Features */}
      <section className="mx-auto max-w-5xl py-12 px-6">
        <h2 className="text-xl font-bold text-white mb-6">Key Platform Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 hover:border-blue-500/50 transition-all">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-400 font-bold text-xl">
              🔍
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Find Career Mentors</h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Filter alumni by department, batch year, job role, and company location to get 1-on-1 industry guidance.
            </p>
            <Link to="/alumni-directory" className="text-xs font-semibold text-blue-400 hover:underline">
              Search Alumni &rarr;
            </Link>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 hover:border-green-500/50 transition-all">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10 text-green-400 font-bold text-xl">
              📅
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Workshops & Meetups</h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Register for upcoming technical guest lectures, hackathons, and official alumni reunions hosted by your institute.
            </p>
            <Link to="/events" className="text-xs font-semibold text-green-400 hover:underline">
              Browse Events &rarr;
            </Link>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 hover:border-purple-500/50 transition-all">
            <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-400 font-bold text-xl">
              💬
            </div>
            <h3 className="text-base font-semibold text-white mb-2">Direct Networking</h3>
            <p className="text-xs text-slate-400 mb-4 leading-relaxed">
              Reach out directly to graduates working across software engineering, mechanical design, and AI industries.
            </p>
            <Link to="/alumni-directory" className="text-xs font-semibold text-purple-400 hover:underline">
              Start Chatting &rarr;
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
