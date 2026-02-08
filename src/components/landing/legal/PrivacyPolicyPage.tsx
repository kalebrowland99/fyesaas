import React from 'react';

const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white">
      <main className="px-8 py-16 max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 text-center">Privacy Policy for ChatMRR</h1>
        <p className="text-sm text-gray-500 mb-10 text-center">Effective Date: May 15, 2025</p>

        <div className="space-y-6 text-gray-700">
          <p className="leading-relaxed">ChatMRR ("we", "our", or "us") operates the website <a href="https://www.chatmrr.com" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-700 underline">https://www.chatmrr.com</a>. This Privacy Policy describes how we collect, use, and protect your personal information when you use our services.</p>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Information We Collect</h2>
            <p className="mb-2 leading-relaxed"><strong>Personal Information:</strong> When you sign in using Google OAuth, we collect your name, email address, and profile picture.</p>
            <p className="mb-2 leading-relaxed"><strong>Gmail and Calendar Data:</strong> With your explicit consent, we access your Gmail metadata and Google Calendar events to support features like inbox viewing and scheduling.</p>
            <p className="leading-relaxed"><strong>Usage Data:</strong> We may collect anonymized usage data to monitor performance and improve our services.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-2 pl-4 leading-relaxed">
              <li>To authenticate and identify you</li>
              <li>To display your email metadata and calendar events</li>
              <li>To allow you to mark emails as read or create calendar events</li>
              <li>To personalize and improve user experience</li>
              <li>To provide customer support and communicate updates</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Sharing Your Information</h2>
            <p className="mb-2 leading-relaxed">We do not sell or rent your data. Your information may be shared only:</p>
            <ul className="list-disc list-inside space-y-2 pl-4 leading-relaxed">
              <li>With your consent</li>
              <li>With service providers (e.g., Google APIs) required to operate core features</li>
              <li>To comply with legal obligations</li>
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Security</h2>
            <p className="leading-relaxed">We use industry-standard encryption and access controls to protect your data.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Your Rights and Choices</h2>
            <p className="leading-relaxed">You may access, correct, or delete your personal data at any time. You may also revoke access via your Google account settings. To exercise these rights, contact us at <a href="mailto:support@chatmrr.com" className="text-purple-600 hover:text-purple-700 underline">support@chatmrr.com</a>.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Third-Party Services</h2>
            <p className="leading-relaxed">
              ChatMRR integrates with Google APIs and adheres to the Google API Services User Data Policy, including the Limited Use requirements.
            </p>
            <p className="leading-relaxed mt-2">
              <strong>AI/ML Disclosure:</strong> ChatMRR does <u>not</u> use any data obtained through Google Workspace APIs (including Gmail and Calendar) to develop, improve, or train generalized AI or machine learning (ML) models.
            </p>
          </section>


          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Changes to This Policy</h2>
            <p className="leading-relaxed">We may update this Privacy Policy from time to time. Any changes will be posted on this page with an updated effective date.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">Contact Us</h2>
            <p className="leading-relaxed">If you have any questions, contact us at:</p>
            <p className="leading-relaxed">Email: <a href="mailto:support@chatmrr.com" className="text-purple-600 hover:text-purple-700 underline">support@chatmrr.com</a></p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default PrivacyPolicyPage; 