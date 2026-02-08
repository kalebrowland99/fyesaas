import React, { useState, useEffect } from 'react';
import { getAvatarSignedUrl, getInitials } from '../../utils/avatar';

interface AvatarProps {
    avatarUrl?: string;
    displayName?: string;
    email?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    onClick?: () => void;
}

const Avatar: React.FC<AvatarProps> = ({
    avatarUrl,
    displayName,
    email,
    size = 'md',
    onClick
}) => {
    const [signedUrl, setSignedUrl] = useState<string | undefined>(undefined);

    useEffect(() => {
        const loadAvatarUrl = async () => {
            console.log(`Avatar component: Processing avatarUrl: "${avatarUrl}"`);
            const url = await getAvatarSignedUrl(avatarUrl);
            console.log(`Avatar component: Resulting signedUrl: "${url}"`);
            setSignedUrl(url);
        };

        loadAvatarUrl();
    }, [avatarUrl]);

    const sizeClasses = {
        sm: 'w-8 h-8 text-sm',
        md: 'w-10 h-10 text-base',
        lg: 'w-16 h-16 text-2xl',
        xl: 'w-20 h-20 text-3xl'
    };

    return (
        <div
            onClick={onClick}
            className={`
                ${sizeClasses[size]}
                rounded-full
                flex
                items-center
                justify-center
                font-semibold
                overflow-hidden
                ${onClick ? 'cursor-pointer hover:ring-2 hover:ring-black transition-all duration-150 ease-in-out' : ''}
                ${signedUrl ? 'bg-gray-200' : 'bg-gray-700 text-white'}
                ${onClick ? 'border-2 border-white shadow-md' : ''}
            `}
        >
            {signedUrl ? (
                <img
                    src={signedUrl}
                    alt={displayName || email || 'User Avatar'}
                    className="w-full h-full object-cover"
                />
            ) : (
                <span>{getInitials(displayName, email)}</span>
            )}
        </div>
    );
};

export default Avatar; 