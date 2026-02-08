export interface Email {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  unread: boolean;
}

export const validateToken = async (token: string): Promise<boolean> => {
  try {
    // In a real implementation, this would validate the token with Google's API
    // For now, we'll just check if it exists and has a reasonable length
    return token.length > 0;
  } catch (error) {
    console.error("Error validating token:", error);
    return false;
  }
};

interface GmailHeader {
  name: string;
  value: string;
}

interface GmailMessage {
  id: string;
  threadId: string;
  payload: {
    headers: GmailHeader[];
  };
  snippet: string;
}

export const tryRefreshGoogleToken = async (): Promise<string | null> => {
  try {
    // In a real implementation, this would refresh the token using Google's refresh token
    // For now, we'll just return null to indicate no refresh was needed
    return null;
  } catch (error) {
    console.error("Error refreshing token:", error);
    return null;
  }
};

export const storeGoogleTokenForUser = async (
  userId: string,
  token: string,
  email: string
): Promise<void> => {
  try {
    // Store token in localStorage for demo purposes
    localStorage.setItem("gummybook_google_token", token);
    localStorage.setItem("gummybook_google_email", email);
    localStorage.setItem("gummybook_google_user_id", userId);

    // In a real implementation, you would store this in your database
    // await supabase.from('user_connections').upsert({
    //   user_id: userId,
    //   provider: 'google',
    //   access_token: token,
    //   email: email,
    //   updated_at: new Date().toISOString()
    // });
  } catch (error) {
    console.error("Error storing token:", error);
    throw error;
  }
};

export const fetchUnreadEmails = async (token: string): Promise<Email[]> => {
  try {
    // Fetch unread emails from Gmail API
    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages?q=is:unread",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch emails: ${response.statusText}`);
    }

    const data = await response.json();
    const messages = data.messages || [];

    // Fetch details for each message
    const emailPromises = messages.map(async (message: { id: string }) => {
      const detailResponse = await fetch(
        `https://gmail.googleapis.com/gmail/v1/users/me/messages/${message.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!detailResponse.ok) {
        throw new Error(
          `Failed to fetch message details: ${detailResponse.statusText}`
        );
      }

      const detailData = (await detailResponse.json()) as GmailMessage;
      const headers = detailData.payload.headers;

      // Extract email details from headers
      const subject =
        headers.find((h: GmailHeader) => h.name === "Subject")?.value || "";
      const from =
        headers.find((h: GmailHeader) => h.name === "From")?.value || "";
      const date =
        headers.find((h: GmailHeader) => h.name === "Date")?.value ||
        new Date().toISOString();

      // Get message snippet
      const snippet = detailData.snippet || "";

      return {
        id: message.id,
        threadId: detailData.threadId,
        subject,
        from,
        date,
        snippet,
        unread: true,
      };
    });

    const emails = await Promise.all(emailPromises);
    return emails;
  } catch (error) {
    console.error("Error fetching emails:", error);
    // Return empty array instead of sample data
    return [];
  }
};

export const markEmailsAsRead = async (token: string, emailIds: string[]): Promise<boolean> => {
  if (!emailIds || emailIds.length === 0) {
    console.log("No email IDs provided to mark as read");
    return false;
  }
  
  try {
    // Gmail API request to modify messages by adding the UNREAD label
    // https://developers.google.com/gmail/api/reference/rest/v1/users.messages/batchModify
    const response = await fetch(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/batchModify",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ids: emailIds,
          removeLabelIds: ["UNREAD"],
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.text();
      throw new Error(`Failed to mark emails as read: ${response.status} ${response.statusText} - ${errorData}`);
    }

    // If successful, the API returns an empty response with status 204
    console.log(`Successfully marked ${emailIds.length} emails as read`);
    return true;
  } catch (error) {
    console.error("Error marking emails as read:", error);
    return false;
  }
};
