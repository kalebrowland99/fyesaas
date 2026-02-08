import React from 'react';
import { X } from 'lucide-react';

export interface DesignSettings {
  theme: 'light' | 'dark' | 'modern' | 'classic';
  template: 'default' | 'minimal' | 'professional' | 'creative';
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  logoPosition: 'left' | 'center' | 'right';
  showBorder: boolean;
  borderStyle: 'solid' | 'dashed' | 'dotted';
  borderColor: string;
  backgroundImage?: string;
  invoiceWidth?: number;
  customCSS?: string;
}

interface InvoiceDesignSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  designSettings: DesignSettings;
  onUpdateSetting: (key: keyof DesignSettings, value: any) => void;
  extraControls?: boolean;
}

const THEME_OPTIONS = [
  { value: 'light', label: 'Light', preview: 'bg-white' },
  { value: 'dark', label: 'Dark', preview: 'bg-gray-900' },
  { value: 'modern', label: 'Modern', preview: 'bg-gradient-to-br from-blue-50 to-indigo-50' },
  { value: 'classic', label: 'Classic', preview: 'bg-amber-50' }
];

const TEMPLATE_OPTIONS = [
  { value: 'default', label: 'Default', preview: 'border border-gray-200' },
  { value: 'minimal', label: 'Minimal', preview: 'border-0' },
  { value: 'professional', label: 'Professional', preview: 'border-l-4 border-blue-500' },
  { value: 'creative', label: 'Creative', preview: 'border-2 border-dashed border-purple-500' }
];

const FONT_OPTIONS = [
  { value: 'Inter', label: 'Inter' },
  { value: 'Roboto', label: 'Roboto' },
  { value: 'Open Sans', label: 'Open Sans' },
  { value: 'Montserrat', label: 'Montserrat' }
];

const InvoiceDesignSidebar: React.FC<InvoiceDesignSidebarProps> = ({
  isOpen,
  onClose,
  designSettings,
  onUpdateSetting,
  extraControls
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 shadow-lg overflow-y-auto z-50">
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Design Settings</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Theme Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Theme
            </label>
            <div className="grid grid-cols-2 gap-2">
              {THEME_OPTIONS.map(theme => (
                <button
                  key={theme.value}
                  onClick={() => onUpdateSetting('theme', theme.value)}
                  className={`p-2 rounded-lg border ${
                    designSettings.theme === theme.value
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  } ${theme.preview}`}
                >
                  {theme.label}
                </button>
              ))}
            </div>
          </div>

          {/* Template Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Template
            </label>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATE_OPTIONS.map(template => (
                <button
                  key={template.value}
                  onClick={() => onUpdateSetting('template', template.value)}
                  className={`p-2 rounded-lg ${
                    designSettings.template === template.value
                      ? 'ring-2 ring-blue-500'
                      : 'hover:border-gray-300'
                  } ${template.preview}`}
                >
                  {template.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Primary Color
            </label>
            <input
              type="color"
              value={designSettings.primaryColor}
              onChange={(e) => onUpdateSetting('primaryColor', e.target.value)}
              className="w-full h-10 rounded-lg cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Secondary Color
            </label>
            <input
              type="color"
              value={designSettings.secondaryColor}
              onChange={(e) => onUpdateSetting('secondaryColor', e.target.value)}
              className="w-full h-10 rounded-lg cursor-pointer"
            />
          </div>

          {/* Font Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Font Family
            </label>
            <select
              value={designSettings.fontFamily}
              onChange={(e) => onUpdateSetting('fontFamily', e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {FONT_OPTIONS.map(font => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          {/* Logo Position */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Logo Position
            </label>
            <div className="flex space-x-2">
              {['left', 'center', 'right'].map((position) => (
                <button
                  key={position}
                  onClick={() => onUpdateSetting('logoPosition', position)}
                  className={`flex-1 p-2 rounded-lg border ${
                    designSettings.logoPosition === position
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {position.charAt(0).toUpperCase() + position.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Border Settings */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">
                Show Border
              </label>
              <input
                type="checkbox"
                checked={designSettings.showBorder}
                onChange={(e) => onUpdateSetting('showBorder', e.target.checked)}
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
            </div>
            {designSettings.showBorder && (
              <>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Border Style
                </label>
                <select
                  value={designSettings.borderStyle}
                  onChange={(e) => onUpdateSetting('borderStyle', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="solid">Solid</option>
                  <option value="dashed">Dashed</option>
                  <option value="dotted">Dotted</option>
                </select>
                <label className="block text-sm font-medium text-gray-700 mt-2 mb-2">
                  Border Color
                </label>
                <input
                  type="color"
                  value={designSettings.borderColor}
                  onChange={(e) => onUpdateSetting('borderColor', e.target.value)}
                  className="w-full h-10 rounded-lg cursor-pointer"
                />
              </>
            )}
          </div>

          {/* Extra Controls */}
          {extraControls && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Background Image URL
                </label>
                <input
                  type="text"
                  value={designSettings.backgroundImage || ''}
                  onChange={e => onUpdateSetting('backgroundImage', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Invoice Width (px)
                </label>
                <input
                  type="number"
                  min={300}
                  max={1200}
                  value={designSettings.invoiceWidth || 700}
                  onChange={e => onUpdateSetting('invoiceWidth', Number(e.target.value))}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Custom CSS
                </label>
                <textarea
                  value={designSettings.customCSS || ''}
                  onChange={e => onUpdateSetting('customCSS', e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg font-mono"
                  rows={4}
                  placeholder={".invoice-title { font-size: 2rem; }"}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvoiceDesignSidebar; 