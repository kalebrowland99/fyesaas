import React, { useState, useEffect } from 'react';

export interface NoteEditorProps {
  initialContent?: string;
  onChange: (content: string) => void;
}

export const NoteEditor: React.FC<NoteEditorProps> = ({
  initialContent = '',
  onChange
}) => {
  const [content, setContent] = useState(initialContent);

  useEffect(() => {
    setContent(initialContent);
  }, [initialContent]);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setContent(e.target.value);
    onChange(e.target.value);
  };

  return (
    <textarea
      className="w-full min-h-[300px] p-4 text-gray-700 focus:outline-none resize-none"
      placeholder="Write your note here..."
      value={content}
      onChange={handleChange}
    />
  );
}; 