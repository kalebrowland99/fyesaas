import React from 'react';

const TermsOfServicePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white">
      <main className="px-8 py-16 max-w-3xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-6 text-center">Terms of Service for ChatMRR</h1>
        <p className="text-sm text-gray-500 mb-10 text-center">Effective Date: May 15, 2025</p>

        <div className="space-y-6 text-gray-700">
          <p className="leading-relaxed">These Terms of Service ("Terms") govern your use of the ChatMRR application and website located at <a href="https://www.chatmrr.com" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:text-purple-700 underline">https://www.chatmrr.com</a>. By accessing or using the service, you agree to be bound by these Terms.</p>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">1. Use of Our Service</h2>
            <p className="leading-relaxed">You must be at least 13 years old to use ChatMRR. You agree to use our service only for lawful purposes and in accordance with these Terms.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">2. Account Registration and Security</h2>
            <p className="leading-relaxed">You may access ChatMRR using Google OAuth. You are responsible for maintaining the confidentiality of your account and any activity that occurs under it.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">3. Data Access and Permissions</h2>
            <p className="leading-relaxed">ChatMRR requests access to your Google account data (profile, email, Gmail, and calendar) with your explicit consent. These permissions are used only to support the features you interact with, and never for unauthorized or automated use.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">4. Acceptable Use</h2>
            <p className="leading-relaxed">You agree not to misuse the service or attempt to interfere with its normal operation. This includes uploading malicious code, reverse engineering, or scraping content.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">5. Intellectual Property</h2>
            <p className="leading-relaxed">All content, trademarks, and code associated with ChatMRR are owned by us or licensed to us. You may not reproduce or distribute them without permission.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">6. Termination</h2>
            <p className="leading-relaxed">We reserve the right to suspend or terminate access to the service at our discretion if we detect misuse or violation of these Terms.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">7. Limitation of Liability</h2>
            <p className="leading-relaxed">ChatMRR is provided "as is" without warranties of any kind. We are not liable for any damages arising from your use of the service.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">8. Changes to These Terms</h2>
            <p className="leading-relaxed">We may update these Terms from time to time. Continued use of the service after changes means you accept the revised Terms.</p>
          </section>

          <section>
            <h2 className="text-2xl font-semibold text-gray-800 mt-8 mb-4">9. Contact Us</h2>
            <p className="leading-relaxed">For any questions or concerns, contact us at:</p>
            <p className="leading-relaxed">Email: <a href="mailto:support@chatmrr.com" className="text-purple-600 hover:text-purple-700 underline">support@chatmrr.com</a></p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default TermsOfServicePage; 