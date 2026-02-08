import React, { useState, useEffect } from 'react';
import { supabase } from '../../../lib/supabase';
import { User } from '@supabase/supabase-js';
import TextButton from '../../common/TextButton';

interface WorkspaceViewProps {
  user: User | null;
  tab: string;
}

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  user,
  tab
}) => {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="text-4xl">
              ☕️
            </div>
            <div className="flex flex-col">
              <h1 className="text-3xl font-bold">Kaleb's Project</h1>
              <div className="flex items-center ml-4">
                <span className="text-gray-500 mr-2">Wedding</span>
                <span className="text-gray-400">•</span>
                <span className="text-gray-500 ml-2">TBD</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium hover:bg-gray-50">
                Visible to you
              </button>
            </div>
            <div className="relative">
              <button className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium flex items-center hover:bg-gray-50">
                <svg
                  className="w-5 h-5 mr-2"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="4"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path
                    d="M3 12H9M15 12H21"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12 3V9M12 15V21"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
      
              </button>
            </div>
            <div className="relative">
              <button className="bg-black text-white px-6 py-2 rounded-lg font-medium flex items-center">
                SCHEDULE
              </button>
            </div>
            <div className="relative">
              <button className="bg-black text-white px-6 py-2 rounded-lg font-medium flex items-center">
                UPLOAD
              </button>
            </div>
            <div className="relative">
              <button className="bg-black text-white px-6 py-2 rounded-lg font-medium flex items-center">
                CREATE FILE
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex px-6">
          <button
            className={`py-4 px-8 text-sm font-medium ${
              tab === "activity"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500"
            }`}
          >
            Activity
          </button>
          <button
            className={`py-4 px-8 text-sm font-medium ${
              tab === "files"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500"
            }`}
          >
            Files
          </button>
          <button
            className={`py-4 px-8 text-sm font-medium ${
              tab === "payments"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500"
            }`}
          >
            Payments
          </button>
          <button
            className={`py-4 px-8 text-sm font-medium ${
              tab === "notes"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500"
            }`}
          >
            Notes
          </button>
          <button
            className={`py-4 px-8 text-sm font-medium ${
              tab === "details"
                ? "text-blue-600 border-b-2 border-blue-600"
                : "text-gray-500"
            }`}
          >
            Details
          </button>
        </div>
      </div>

      {/* Content area - Activity tab content */}
      <div className="p-6">
        <div className="flex">
          {/* Left column - Activity feed */}
          <div className="w-3/4 pr-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center border border-gray-200 rounded-lg p-3 mb-6">
                <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center mr-4">
                  <span className="font-medium text-gray-500">KR</span>
                </div>
                <input
                  type="text"
                  placeholder="Send email"
                  className="w-full bg-transparent outline-none"
                />
                <button className="text-gray-400 ml-2">
                  <svg
                    className="w-6 h-6"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M12 8V16M8 12H16"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>

              <div className="mb-6 pb-6 border-b border-gray-100">
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                    <svg
                      className="w-5 h-5 text-gray-500"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M10 9L6 12L10 15"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M14 9L18 12L14 15"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                  <div>
                    <div className="font-medium">kaleb</div>
                    <div className="text-sm text-gray-500">
                      scheduled for Thu, Jan 16, 2025
                    </div>
                  </div>
                  <div className="ml-auto text-sm text-gray-500">
                    {new Date().toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center mb-4">
                  <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mr-3">
                    <span className="font-medium text-gray-500">KR</span>
                  </div>
                  <div>
                    <div className="font-medium">You</div>
                    <div className="text-sm text-gray-500">
                      created a draft: Invoice
                    </div>
                  </div>
                  <div className="ml-auto text-sm text-gray-500">
                    {new Date().toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric'
                    })}
                  </div>
                </div>
                <div className="text-sm text-gray-500 ml-14">
                  Only visible to you
                </div>
              </div>
            </div>
          </div>

          {/* Right column - Project sidebar */}
          <div className="w-1/4">
            <div className="space-y-4">
              {/* Only visible to you section */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="flex items-center mb-2">
                  <svg
                    className="w-5 h-5 text-gray-400 mr-2"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      cx="12"
                      cy="12"
                      r="9"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M12 12V8"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <circle cx="12" cy="16" r="1" fill="currentColor" />
                  </svg>
                  <span className="font-medium text-sm">
                    Only visible to you
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Private place for you and your internal team to manage this
                  project.
                </p>
              </div>

              {/* Stage section */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-medium text-sm">Stage</span>
                  <div className="relative">
                    <TextButton className="text-xs flex items-center">
                      <svg
                        className="w-4 h-4 mr-1"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M12 4V20M4 12H20"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        />
                      </svg>
                      Inquiry
                    </TextButton>
                  </div>
                </div>
              </div>

              {/* Lead Source section */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-medium text-sm">Lead Source</span>
                  <button className="text-gray-400">
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12 4V20M4 12H20"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
                <div className="text-sm text-gray-500">Unknown</div>
              </div>

              {/* Tags section */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-medium text-sm">Tags</span>
                </div>
                <div className="flex items-center">
                  <input
                    type="text"
                    placeholder="Add tags..."
                    className="text-sm text-gray-500 bg-transparent outline-none"
                  />
                </div>
                <div className="mt-2 text-xs text-blue-600">
                  <a href="#">Manage company tags</a>
                </div>
              </div>

              {/* Time Tracker */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-medium text-sm">Time Tracker</span>
                  <button className="text-gray-400">
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12 4V20M4 12H20"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Tasks */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-medium text-sm">Tasks</span>
                  <button className="text-gray-400">
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12 4V20M4 12H20"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Automations */}
              <div className="bg-white rounded-lg shadow-sm p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-medium text-sm">Automations</span>
                  <button className="text-gray-400">
                    <svg
                      className="w-4 h-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M12 4V20M4 12H20"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}; 