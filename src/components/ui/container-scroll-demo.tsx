"use client";
import React from "react";
import { ContainerScroll } from "@/components/ui/container-scroll-animation";

export function HeroScrollDemo() {
  return (
    <div className="flex flex-col overflow-visible pb-20 md:pb-20">
      <ContainerScroll
        titleComponent={
          <>
            <h1 className="text-[clamp(1.5rem,5vw,2.25rem)] font-semibold text-black dark:text-white leading-tight">
              Streamline your business with <br />
              <span className="block text-[clamp(3rem,13vw,6rem)] font-bold mt-0 leading-none">
                ChatMRR
              </span>
            </h1>
          </>
        }
      >
        <div className="h-full w-full bg-gray-50 rounded-2xl p-2 md:p-4 flex flex-col overflow-hidden">
          {/* Real ChatMRR Dashboard Header */}
          <div className="bg-white rounded-lg shadow-sm p-2 md:p-4 mb-2 md:mb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 md:gap-3">
                <div className="w-5 h-5 md:w-8 md:h-8 bg-purple-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-xs md:text-sm">GB</span>
                </div>
                <div>
                  <div className="font-semibold text-gray-800 text-xs md:text-sm">Good morning ☕️</div>
                  <div className="text-xs text-gray-500">Tuesday, January 21</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 md:w-8 md:h-8 bg-gray-200 rounded-full"></div>
              </div>
            </div>
          </div>

          {/* Real Stats Row */}
          <div className="bg-white rounded-lg shadow-sm mb-2 md:mb-4">
            <div className="flex divide-x divide-gray-200">
              <div className="flex-1 p-1.5 md:p-3">
                <div className="text-xs text-gray-500 mb-0.5 md:mb-1">
                  <span className="md:hidden">Leads</span>
                  <span className="hidden md:inline">New Leads</span>
                </div>
                <div className="text-sm md:text-2xl font-semibold">12</div>
              </div>
              <div className="flex-1 p-1.5 md:p-3">
                <div className="text-xs text-gray-500 mb-0.5 md:mb-1">
                  <span className="md:hidden">Unread</span>
                  <span className="hidden md:inline">Unread messages</span>
                </div>
                <div className="text-sm md:text-2xl font-semibold">3</div>
              </div>
              <div className="flex-1 p-1.5 md:p-3">
                <div className="text-xs text-gray-500 mb-0.5 md:mb-1">Tasks</div>
                <div className="text-sm md:text-2xl font-semibold">7</div>
              </div>
              <div className="flex-1 p-1.5 md:p-3">
                <div className="text-xs text-gray-500 mb-0.5 md:mb-1">
                  <span className="md:hidden">2025</span>
                  <span className="hidden md:inline">2025 bookings</span>
                </div>
                <div className="text-sm md:text-2xl font-semibold">$91,542</div>
              </div>
            </div>
          </div>
          
          {/* Real Main Dashboard Panels */}
          <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-1.5 md:gap-4 min-h-0">
            {/* Start With Panel */}
            <div className="bg-white rounded-md shadow-sm p-1.5 md:p-3 flex flex-col">
              <h2 className="text-xs md:text-sm font-medium mb-1.5 md:mb-3">Start with</h2>
              <div className="space-y-1 md:space-y-2">
                <button className="border rounded-md p-1 md:p-2 flex items-center gap-1 md:gap-2 hover:bg-gray-50 text-xs w-full">
                  <span className="text-xs">📁</span>
                  <span className="hidden md:inline">New project</span>
                  <span className="md:hidden">Project</span>
                </button>
                <button className="border rounded-md p-1 md:p-2 flex items-center gap-1 md:gap-2 hover:bg-gray-50 text-xs w-full">
                  <span className="text-xs">🧾</span>
                  <span className="hidden md:inline">New invoice</span>
                  <span className="md:hidden">Invoice</span>
                </button>
                <button className="border rounded-md p-1 md:p-2 flex items-center gap-1 md:gap-2 hover:bg-gray-50 text-xs w-full">
                  <span className="text-xs">🖋</span>
                  <span className="hidden md:inline">New contract</span>
                  <span className="md:hidden">Contract</span>
                </button>
                <button className="border rounded-md p-1 md:p-2 flex items-center gap-1 md:gap-2 hover:bg-gray-50 text-xs w-full">
                  <span className="text-xs">📅</span>
                  <span className="hidden md:inline">New schedule</span>
                  <span className="md:hidden">Schedule</span>
                </button>
                <button className="border rounded-md p-1 md:p-2 flex items-center gap-1 md:gap-2 hover:bg-gray-50 text-xs w-full">
                  <span className="text-xs">📝</span>
                  <span className="hidden md:inline">New form</span>
                  <span className="md:hidden">Form</span>
                </button>
              </div>
            </div>

            {/* Leads Panel */}
            <div className="bg-white rounded-md shadow-sm p-1.5 md:p-3 flex-col hidden md:flex">
              <div className="flex justify-between items-center mb-1.5 md:mb-3">
                <h2 className="text-xs md:text-sm font-medium">Leads</h2>
                <button className="text-xs text-blue-600 hover:underline hidden md:inline">+ New Lead Form</button>
                <button className="text-xs text-blue-600 hover:underline md:hidden">+</button>
              </div>
              <div className="space-y-1 md:space-y-2 flex-1">
                <div className="border rounded-md p-1 md:p-2 hover:bg-gray-50">
                  <div className="font-medium text-xs">Sarah Chen</div>
                  <div className="text-xs text-gray-500 hidden md:block">From: Contact Form</div>
                  <div className="text-xs text-gray-400">Jan 20</div>
                </div>
                <div className="border rounded-md p-1 md:p-2 hover:bg-gray-50">
                  <div className="font-medium text-xs">Tech Startup Inc.</div>
                  <div className="text-xs text-gray-500 hidden md:block">Project</div>
                  <div className="text-xs text-gray-400">Jan 19</div>
                </div>
                <div className="border rounded-md p-1 md:p-2 hover:bg-gray-50">
                  <div className="font-medium text-xs">David Kim</div>
                  <div className="text-xs text-gray-500 hidden md:block">From: Newsletter</div>
                  <div className="text-xs text-gray-400">Jan 18</div>
                </div>
              </div>
            </div>

            {/* Calendar Panel */}
            <div className="bg-white rounded-md shadow-sm p-1.5 md:p-3 flex flex-col">
              <div className="flex justify-between items-center mb-1.5 md:mb-3">
                <h2 className="text-xs md:text-sm font-medium">Calendar</h2>
                <button className="p-1 text-gray-500 hover:text-gray-700 rounded">
                  <svg className="w-2 h-2 md:w-3 md:h-3" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M4 2a1 1 0 011 1v1h10V3a1 1 0 112 0v1h2a2 2 0 012 2v10a2 2 0 01-2 2H3a2 2 0 01-2-2V6a2 2 0 012-2h2V3a1 1 0 011-1zm3 8a1 1 0 100-2 1 1 0 000 2zm0 4a1 1 0 100-2 1 1 0 000 2zm4-4a1 1 0 100-2 1 1 0 000 2zm0 4a1 1 0 100-2 1 1 0 000 2zm4-8a1 1 0 100-2 1 1 0 000 2zm-4 4a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd"></path>
                  </svg>
                </button>
              </div>
              <div className="space-y-1 md:space-y-2 flex-1">
                <div className="border rounded-lg p-1 md:p-2 flex gap-1 md:gap-2">
                  <div className="bg-blue-100 p-0.5 md:p-1 rounded-md flex items-center w-6 md:w-10">
                    <span className="bg-blue-500 w-0.5 h-full rounded-full"></span>
                    <div className="flex flex-col justify-center items-center w-full">
                      <p className="text-xs font-semibold">21</p>
                      <p className="text-xs font-medium tracking-wide uppercase hidden md:block">Jan</p>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-xs">Client Review</h3>
                    <span className="text-xs text-gray-500">10:00 AM</span>
                  </div>
                </div>
                <div className="border rounded-lg p-1 md:p-2 flex gap-1 md:gap-2">
                  <div className="bg-green-100 p-0.5 md:p-1 rounded-md flex items-center w-6 md:w-10">
                    <span className="bg-green-500 w-0.5 h-full rounded-full"></span>
                    <div className="flex flex-col justify-center items-center w-full">
                      <p className="text-xs font-semibold">22</p>
                      <p className="text-xs font-medium tracking-wide uppercase hidden md:block">Jan</p>
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="font-medium text-xs">Project Kickoff</h3>
                    <span className="text-xs text-gray-500">2:00 PM</span>
                  </div>
                </div>
              </div>
              <div className="pt-1 md:pt-2 text-center">
                <a href="#" className="text-xs text-gray-700 hover:underline hidden md:inline">
                  View full calendar →
                </a>
                <a href="#" className="text-xs text-gray-700 hover:underline md:hidden">
                  View calendar →
                </a>
              </div>
            </div>

            {/* Tasks Panel */}
            <div className="bg-white rounded-md shadow-sm p-1.5 flex flex-col md:hidden">
              <div className="flex justify-between items-center mb-1.5">
                <h2 className="text-xs font-medium">Tasks</h2>
                <button className="text-xs text-blue-600 hover:underline">+</button>
              </div>
              <div className="space-y-1 flex-1">
                <div className="border rounded-md p-1 hover:bg-gray-50 flex items-center gap-1">
                  <div className="w-3 h-3 border border-gray-300 rounded-full flex-shrink-0"></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-xs truncate">Review contracts</div>
                    <div className="text-xs text-gray-400">Today 2pm</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Notes Panel */}
            <div className="bg-white rounded-md shadow-sm p-1.5 flex flex-col md:hidden">
              <div className="flex justify-between items-center mb-1.5">
                <h2 className="text-xs font-medium">Notes</h2>
                <button className="text-xs text-blue-600 hover:underline">+</button>
              </div>
              <div className="space-y-1 flex-1">
                <div className="border rounded-md p-1 hover:bg-gray-50">
                  <div className="font-medium text-xs truncate">Meeting notes</div>
                  <div className="text-xs text-gray-500">Client discussed new...</div>
                  <div className="text-xs text-gray-400">Jan 21</div>
                </div>
              </div>
            </div>
          </div>

          {/* Activity Feed - Mobile Only */}
          <div className="bg-white rounded-md shadow-sm p-1.5 mt-2 md:hidden">
            <div className="flex justify-between items-center mb-1.5">
              <h2 className="text-xs font-medium">Recent Activity</h2>
              <button className="text-xs text-gray-500">View all</button>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 p-1">
                <div className="w-2 h-2 bg-green-500 rounded-full flex-shrink-0"></div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs">Payment received from Tech Startup Inc.</div>
                  <div className="text-xs text-gray-400">2 hours ago</div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-1">
                <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0"></div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs">New form submission from Sarah Chen</div>
                  <div className="text-xs text-gray-400">4 hours ago</div>
                </div>
              </div>
              <div className="flex items-center gap-2 p-1">
                <div className="w-2 h-2 bg-purple-500 rounded-full flex-shrink-0"></div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs">Contract signed by David Kim</div>
                  <div className="text-xs text-gray-400">Yesterday</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </ContainerScroll>
    </div>
  );
} 