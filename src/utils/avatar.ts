import { supabase } from '../lib/supabase';

export const getAvatarSignedUrl = async (avatarUrl?: string): Promise<string | undefined> => {
    console.log(`getAvatarSignedUrl: Input URL: "${avatarUrl}"`);
    
    if (!avatarUrl) {
        console.log('getAvatarSignedUrl: No avatarUrl provided');
        return undefined;
    }
    
    // If it's already an HTTP URL, return as is
    if (avatarUrl.startsWith('http')) {
        console.log('getAvatarSignedUrl: URL is already HTTP, returning as-is');
        return avatarUrl;
    }

    try {
        console.log(`getAvatarSignedUrl: Getting signed URL for: "${avatarUrl}"`);
        // Get signed URL from Supabase storage
        const { data, error } = await supabase.storage
            .from('avatars')
            .createSignedUrl(avatarUrl, 3600); // 1 hour expiry

        if (error) {
            console.error("Error creating signed URL:", error);
            return undefined;
        }

        console.log(`getAvatarSignedUrl: Successfully generated signed URL: "${data?.signedUrl}"`);
        return data?.signedUrl;
    } catch (error) {
        console.error("Error in getAvatarSignedUrl:", error);
        return undefined;
    }
};

export const getInitials = (name?: string, email?: string): string => {
    if (name && name !== 'undefined') {
        const parts = name.split(' ');
        if (parts.length > 1) {
            return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    }
    if (email) {
        return email.substring(0, 2).toUpperCase();
    }
    return 'U';
}; 