import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface ConnectEmailModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function ConnectEmailModal({ isOpen, onClose }: ConnectEmailModalProps) {
  const [email, setEmail] = useState('')

  if (!isOpen) return null

  return (
    <motion.div 
      className="fixed inset-0 z-50 flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      {/* Blurred, dark background */}
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      
      {/* Email Connection Modal */}
      <motion.div 
        className="relative w-full max-w-[480px] z-10 rounded-md border border-gray-200 shadow-xl bg-white"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        transition={{ type: "spring", bounce: 0.3 }}
      >
        <div className="flex justify-between items-center p-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold">Connect your email</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
        
        <div className="p-6">
          {/* Bullet points section */}
          <div className="mb-6">
            <ul className="space-y-4">
              <li className="flex items-start p-2 rounded">
                <span className="mr-2 font-bold">•</span>
                <span className="font-medium">Outgoing communication will be sent from the associated email address.</span>
              </li>
              <li className="flex items-start p-2 rounded">
                <span className="mr-2 font-bold">•</span>
                <span className="font-medium">Incoming emails from clients will automatically be imported into HoneyBook.</span>
              </li>
              <li className="flex items-start p-2 rounded">
                <span className="mr-2 font-bold">•</span>
                <span className="font-medium">Get AI-powered relationship suggestions as they hit your inbox. (Google only)</span>
              </li>
            </ul>
          </div>
          
          <a href="#" className="text-blue-600 block mb-8">Learn more</a>
          
          <button className="w-full flex items-center justify-center gap-2 bg-blue-500 text-white rounded-lg p-3 hover:bg-blue-600 mb-4">
            <svg className="w-5 h-5 mr-2" viewBox="0 0 48 48">
              <path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12c0-6.627,5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24c0,11.045,8.955,20,20,20c11.045,0,20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
              <path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
              <path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
              <path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
            </svg>
            <span className="font-medium">CONNECT GOOGLE ACCOUNT</span>
          </button>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-white text-gray-500">OR</span>
            </div>
          </div>

          <div className="mb-6">
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="kalebrowland99@gmail.com" 
              className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button 
            className="w-full py-3 bg-black text-white rounded-md font-medium hover:bg-gray-900 transition-all"
          >
            CONTINUE
          </button>

          <div className="flex items-center justify-center mt-4">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-gray-500 mr-2">
              <path d="M8 14C11.3137 14 14 11.3137 14 8C14 4.68629 11.3137 2 8 2C4.68629 2 2 4.68629 2 8C2 11.3137 4.68629 14 8 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M8 5V8M8 11V11.01" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span className="text-sm text-gray-500">Your emails will remain private and secure. We value your privacy.</span>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
} 