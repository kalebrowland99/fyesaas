import React, { useState, useEffect } from 'react';

interface SignatureInputProps {
  label: string;
  value?: string;
  onChange: (base64: string) => void;
  autoUpdate?: boolean;
}

const SignatureInput: React.FC<SignatureInputProps> = ({
  label,
  value,
  onChange,
  autoUpdate = true
}) => {
  const [typedName, setTypedName] = useState('');
  const [showSavedSignature, setShowSavedSignature] = useState(false);
  const fixedFontFamily = 'Great Vibes, cursive';

  const getTypedSignatureImage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `40px ${fixedFontFamily}`;
      ctx.fillStyle = '#222';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(typedName.trim() || ' ', canvas.width / 2, canvas.height / 2);
    }
    return canvas.toDataURL('image/png');
  };

  const handleNameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTypedName(e.target.value);
    setShowSavedSignature(false);
    if (autoUpdate && e.target.value.trim()) {
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 300; tempCanvas.height = 100;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.fillStyle = '#fff'; tempCtx.fillRect(0, 0, 300, 100);
        tempCtx.font = `40px ${fixedFontFamily}`; tempCtx.fillStyle = '#222';
        tempCtx.textAlign = 'center'; tempCtx.textBaseline = 'middle';
        tempCtx.fillText(e.target.value.trim() || ' ', tempCanvas.width / 2, tempCanvas.height / 2);
      }
      onChange(tempCanvas.toDataURL('image/png'));
    }
  };

  const handleSaveTyped = () => {
    if (typedName.trim()) {
      const img = getTypedSignatureImage();
      onChange(img);
      setShowSavedSignature(true);
    } else {
      onChange('');
      setTypedName('');
      setShowSavedSignature(false);
    }
  };

  useEffect(() => {
    // This effect is primarily for autoUpdate = true, which is not our case here.
    // If ContractFormBuilder sets autoUpdate to true, this logic would apply.
    if (autoUpdate && typedName.trim()) {
      // For autoUpdate, generate image from current input value as user types
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = 300; tempCanvas.height = 100;
      const tempCtx = tempCanvas.getContext('2d');
      if (tempCtx) {
        tempCtx.fillStyle = '#fff'; tempCtx.fillRect(0, 0, 300, 100);
        tempCtx.font = `40px ${fixedFontFamily}`; tempCtx.fillStyle = '#222';
        tempCtx.textAlign = 'center'; tempCtx.textBaseline = 'middle';
        tempCtx.fillText(typedName.trim() || ' ', tempCanvas.width / 2, tempCanvas.height / 2);
      }
      onChange(tempCanvas.toDataURL('image/png'));
    }
  }, [typedName, autoUpdate, onChange, fixedFontFamily]); // Removed fixedFontFamily from here if it's constant, but keeping for now as it was in a similar earlier version

  useEffect(() => {
    console.log('[SignatureInput useEffect[value]] props.value (first 20):', value?.substring(0, 20));
    if (value) {
      setShowSavedSignature(true);
      console.log('[SignatureInput useEffect[value]] setShowSavedSignature(true)');
    } else {
      // If props.value is cleared (e.g. parent clears signature), ensure we don't try to show saved.
      setShowSavedSignature(false);
      console.log('[SignatureInput useEffect[value]] setShowSavedSignature(false)');
    }
  }, [value]);


  // --- Preview Logic ---
  let previewContent;
  if (showSavedSignature && value) {
    previewContent = (
      <img src={value} alt="Signature" style={{ maxHeight: '100%', maxWidth: '100%' }} />
    );
  } else if (typedName) {
    previewContent = (
      <span style={{ fontFamily: fixedFontFamily, fontSize: 40, color: '#222' }}>
        {typedName}
      </span>
    );
  } else {
    previewContent = (
      <span style={{ fontFamily: fixedFontFamily, fontSize: '20px', color: '#888' }}>
        Your signature will appear here
      </span>
    );
  }
  console.log(`[SignatureInput PREVIEW] showSaved: ${showSavedSignature}, hasValue: ${!!value}, typedName: "${typedName}"`);
  return (
    <div className="mb-6">
      <label className="block text-sm font-medium text-gray-700 mb-2">{label}</label>
      <div>
        {autoUpdate ? (
          <input
            type="text"
            value={typedName}
            onChange={handleNameInputChange}
            placeholder="Type your name to sign"
            className="w-full px-4 py-3 text-lg border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
          />
        ) : (
          <div className="flex">
            <input
              type="text"
              value={typedName}
              onChange={handleNameInputChange}
              placeholder="Type your name"
              className="flex-1 px-4 py-2 text-lg border border-gray-300 rounded-l-md focus:outline-none focus:ring-2 focus:ring-gray-900 focus:border-gray-900"
            />
            <button
              type="button"
              onClick={handleSaveTyped}
              className={`px-4 py-2 text-white rounded-r-md ${typedName.trim() ? 'bg-gray-900 hover:bg-black' : 'bg-gray-500 hover:bg-gray-600'}`}
            >
              Save
            </button>
          </div>
        )}

        <div className="mt-4 border border-gray-200 rounded-lg p-4 bg-white flex items-center justify-center" style={{ height: '100px' }}>
          {previewContent}
        </div>
      </div>
    </div>
  );
};

export default SignatureInput; 