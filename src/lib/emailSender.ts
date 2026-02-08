import { getFreshGoogleAccessToken } from './googleApi';

interface EmailOptions {
  to: string;
  subject: string;
  body: string;
}

/**
 * Send an email using Gmail API
 * Reference: https://developers.google.com/gmail/api/guides/sending
 */
export async function sendEmail({ to, subject, body }: EmailOptions): Promise<{ success: boolean; error?: string }> {
  try {
    // Get access token with gmail.send scope
    const token = await getFreshGoogleAccessToken('gmail');
    
    if (!token) {
      return { 
        success: false, 
        error: 'No Gmail access token available. Make sure you have connected your Google account with appropriate permissions.' 
      };
    }

    // Format email content as per RFC 2822
    // We're using plain text email format here
    const emailContent = [
      `To: ${to}`,
      `Subject: ${subject}`,
      '',
      body
    ].join('\r\n');

    // Convert the email to base64url encoding
    // Note: We're using btoa() and some extra transformations to make it URL-safe base64
    const encodedEmail = btoa(unescape(encodeURIComponent(emailContent)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
    
    // Send the email via Gmail API
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        raw: encodedEmail
      })
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error('Gmail API error:', errorData);
      return { 
        success: false, 
        error: `Failed to send email: ${response.status} ${response.statusText}` 
      };
    }

    const data = await response.json();
    console.log('Email sent successfully:', data);
    return { success: true };

  } catch (error) {
    console.error('Error sending email:', error);
    return { 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error sending email' 
    };
  }
} 